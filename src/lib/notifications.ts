// Importer le validateur utilisé à la fois par les formulaires et les fonctions serveur.
import { z } from 'zod';
// Réutiliser la liste officielle des rôles afin que le ciblage respecte les accès existants.
import { ACCOUNT_ROLES, type AccountRole } from './admin-access';

// Définir les priorités techniques stables utilisées pour distinguer visuellement les alertes.
export const PRIORITES_NOTIFICATIONS = ['normale', 'importante'] as const;
// Définir le type TypeScript correspondant aux deux priorités autorisées.
export type PrioriteNotification = (typeof PRIORITES_NOTIFICATIONS)[number];

// Valider chaque notification créée ou modifiée depuis l’interface d’administration.
export const notificationFormSchema = z.object({
  // Limiter le titre pour conserver une cloche lisible sur tous les écrans.
  titre: z.string().trim().min(1, 'Le titre est obligatoire.').max(160),
  // Limiter le message tout en permettant une consigne administrative détaillée.
  message: z.string().trim().min(1, 'Le message est obligatoire.').max(2000),
  // Laisser l’administrateur nommer librement la rubrique au lieu de figer une liste dans le code.
  categorie: z.string().trim().min(1, 'La rubrique est obligatoire.').max(60),
  // Refuser toute priorité inconnue avant l’écriture dans PostgreSQL.
  priorite: z.enum(PRIORITES_NOTIFICATIONS),
  // Autoriser uniquement un lien interne commençant par une seule barre oblique.
  lien: z.string().trim().max(300).refine(valeur => valeur === '' || /^\/[A-Za-z0-9/_-]*$/.test(valeur), 'Utilisez un chemin interne simple, par exemple /unites.'),
  // Indiquer si la notification concerne tous les membres disposant d’un compte.
  tous: z.boolean(),
  // Enregistrer les rôles choisis lorsque la notification n’est pas générale.
  roles_cibles: z.array(z.enum(ACCOUNT_ROLES)).max(ACCOUNT_ROLES.length),
}).superRefine((valeur, contexte) => {
  // Exiger au moins un rôle si la diffusion générale et le ciblage individuel sont absents.
  if (!valeur.tous && valeur.roles_cibles.length === 0) {
    // Attacher l’erreur au groupe de cases pour afficher une consigne précise.
    contexte.addIssue({ code: z.ZodIssueCode.custom, path: ['roles_cibles'], message: 'Choisissez tous les membres ou au moins un rôle.' });
  }
});

// Valider les réglages des événements sans permettre de divulgation financière vers un rôle non autorisé.
export const notificationRegleSchema = z.object({
  // Les codes identifient les deux événements existants et ne constituent pas des paramètres de présentation.
  code: z.enum(['depense', 'ssi', 'activite', 'role']),
  // Permettre de suspendre un événement sans retirer le module des espaces privés.
  actif: z.boolean(),
  // Permettre de modifier chaque texte généré depuis l’interface.
  titre: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(2000),
  // Conserver les deux priorités reconnues par les écrans.
  priorite: z.enum(PRIORITES_NOTIFICATIONS),
  // Restreindre les choix aux rôles techniques réellement disponibles.
  roles_cibles: z.array(z.enum(ACCOUNT_ROLES)),
}).superRefine((regle, contexte) => {
  // Le ciblage SSI provient toujours des habilitations protégées, jamais de ces cases.
  const valide = regle.code !== 'depense' ? regle.roles_cibles.length === 0 : regle.roles_cibles.length > 0 && regle.roles_cibles.every(role => ['admin', 'chef_groupe', 'maitre', 'cde', 'tresorier'].includes(role));
  // Refuser les réglages qui augmenteraient les droits d’un responsable d’unité.
  if (!valide) contexte.addIssue({ code: z.ZodIssueCode.custom, path: ['roles_cibles'], message: 'Destinataires incompatibles avec les droits de cet espace.' });
});

// Décrire les champs éditables des règles automatiques.
export type NotificationRegle = z.infer<typeof notificationRegleSchema> & { libelle: string };

// Définir les valeurs effectivement manipulées par le formulaire administrateur.
export type NotificationFormValues = z.infer<typeof notificationFormSchema>;

// Définir une notification destinée à l’affichage personnel, sans exposer les autres destinataires.
export type NotificationMembre = {
  id: string;
  titre: string;
  message: string;
  categorie: string;
  priorite: PrioriteNotification;
  lien: string | null;
  created_at: string;
  lu_le: string | null;
};

// Étendre la notification personnelle avec les champs nécessaires à son administration.
export type NotificationAdmin = NotificationMembre & {
  tous: boolean;
  roles_cibles: AccountRole[];
  updated_at: string;
  deleted_at: string | null;
  ciblage_individuel: boolean;
};

// Fournir un formulaire neuf sans partager un tableau mutable entre plusieurs éditions.
export function notificationVide(): NotificationFormValues {
  // Créer une diffusion générale par défaut pour éviter un premier enregistrement sans destinataire.
  return { titre: '', message: '', categorie: 'general', priorite: 'normale', lien: '', tous: true, roles_cibles: [] };
}

// Déterminer si un message appartient à la cloche du membre, même lorsqu’un administrateur peut tout consulter.
export function notificationPourMembre(
  notification: { tous: boolean; roles_cibles: AccountRole[] },
  roles: string[],
  ciblageIndividuel: boolean,
): boolean {
  // Additionner les trois modes de diffusion : générale, par rôle ou individuelle.
  return notification.tous || ciblageIndividuel || notification.roles_cibles.some(role => roles.includes(role));
}

// Calculer le compteur affiché sur la cloche à partir des dates de lecture réelles.
export function nombreNotificationsNonLues(notifications: Array<Pick<NotificationMembre, 'lu_le'>>): number {
  // Compter uniquement les éléments dont aucune date de lecture n’est enregistrée.
  return notifications.filter(notification => notification.lu_le === null).length;
}

// Formater une date PostgreSQL en français pour la cloche et la page de suivi.
export function formaterDateNotification(date: string): string {
  // Présenter la date et l’heure sans modifier le fuseau réel de l’événement.
  return new Intl.DateTimeFormat('fr', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));
}
