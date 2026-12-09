// Importer le constructeur de fonctions serveur protégées de TanStack Start.
import { createServerFn } from '@tanstack/react-start';
// Importer le validateur de schéma pour contrôler les identifiants transmis par le navigateur.
import { z } from 'zod';
// Importer uniquement le type du client afin de documenter les lectures sans créer de client privilégié.
import type { SupabaseClient } from '@supabase/supabase-js';
// Importer les types générés depuis le schéma PostgreSQL réel.
import type { Database } from '@/integrations/supabase/types';
// Importer le middleware qui valide la session et fournit un client soumis aux politiques RLS.
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
// Réutiliser le contrôle du rôle administrateur existant.
import { assertAdminAccess } from './admin-access';
// Réutiliser les schémas, types et règles de ciblage partagés avec l’interface.
import { notificationFormSchema, notificationPourMembre, notificationRegleSchema, type NotificationRegle, type NotificationAdmin, type NotificationMembre, type PrioriteNotification } from './notifications';

// Définir le client authentifié utilisé par les lectures personnelles.
type ClientAuthentifie = SupabaseClient<Database>;

// Charger les notifications réellement destinées à un membre, y compris lorsqu’il est administrateur.
async function chargerNotificationsMembre(supabase: ClientAuthentifie, userId: string): Promise<NotificationMembre[]> {
  // Lire en parallèle les messages actifs, les rôles du membre et ses ciblages individuels.
  const [notifications, roles, individuelles, ssi] = await Promise.all([
    // La politique RLS limite déjà les non-administrateurs aux messages qui leur sont destinés.
    supabase.from('notifications').select('id,titre,message,categorie,priorite,lien,tous,roles_cibles,created_at,regle_code').is('deleted_at', null).order('created_at', { ascending: false }),
    // Les rôles sont lus dans la table protégée et jamais depuis des données du navigateur.
    supabase.from('user_roles').select('role').eq('user_id', userId),
    // La politique de cette table ne retourne que les destinataires individuels du membre connecté.
    supabase.from('notification_destinataires').select('notification_id').eq('user_id', userId),
    // Recontrôler l’habilitation sociale même pour un administrateur pouvant gérer tous les messages.
    supabase.rpc('can_access_ssi'),
  ]);
  // Refuser de présenter une liste partielle comme si le chargement avait réussi.
  if (notifications.error || roles.error || individuelles.error || ssi.error) throw new Error('Notifications momentanément indisponibles.');
  // Préparer les valeurs utilisées par le filtre personnel.
  const rolesMembre = (roles.data ?? []).map(ligne => ligne.role);
  // Indexer les identifiants individuels pour un filtrage rapide.
  const ciblesIndividuelles = new Set((individuelles.data ?? []).map(ligne => ligne.notification_id));
  // Écarter notamment les alertes destinées à d’autres rôles qu’un administrateur peut gérer mais ne doit pas recevoir.
  const selectionnees = (notifications.data ?? []).filter(notification => (notification.regle_code !== 'ssi' || ssi.data === true) && notificationPourMembre(notification, rolesMembre, ciblesIndividuelles.has(notification.id)));
  // Éviter une requête de lectures vide lorsque le membre n’a aucune notification.
  if (selectionnees.length === 0) return [];
  // Charger uniquement les lectures du titulaire de la session pour les messages retenus.
  const lectures = await supabase.from('notification_lectures').select('notification_id,lu_le').eq('user_id', userId).in('notification_id', selectionnees.map(notification => notification.id));
  // Signaler une indisponibilité plutôt que de marquer faussement tous les messages comme non lus.
  if (lectures.error) throw new Error('Lectures des notifications indisponibles.');
  // Associer chaque identifiant à sa date de lecture personnelle.
  const datesLectures = new Map((lectures.data ?? []).map(lecture => [lecture.notification_id, lecture.lu_le]));
  // Retourner un objet simple sans rôles ni listes d’autres destinataires.
  return selectionnees.map(notification => ({
    id: notification.id,
    titre: notification.titre,
    message: notification.message,
    categorie: notification.categorie,
    priorite: notification.priorite === 'importante' ? 'importante' : 'normale',
    lien: notification.lien,
    created_at: notification.created_at,
    lu_le: datesLectures.get(notification.id) ?? null,
  }));
}

// Fournir la liste personnelle utilisée simultanément par la cloche et la page de suivi.
export const listMyNotifications = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Exécuter toutes les lectures avec les droits du membre authentifié.
    return chargerNotificationsMembre(context.supabase, context.userId);
  });

// Marquer une notification précise comme lue par son destinataire.
export const markNotificationRead = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    // Insérer une seule lecture personnelle ; le conflit éventuel est ignoré sans modifier la date initiale.
    const resultat = await context.supabase.from('notification_lectures').upsert(
      { notification_id: data.id, user_id: context.userId },
      { onConflict: 'notification_id,user_id', ignoreDuplicates: true },
    );
    // La politique RLS refuse la lecture si la notification n’appartient pas au membre.
    if (resultat.error) throw new Error('Impossible de marquer cette notification comme lue.');
    // Confirmer l’opération pour actualiser le compteur de la cloche.
    return { success: true };
  });

// Marquer toutes les notifications actuellement destinées au membre comme lues.
export const markAllNotificationsRead = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Recharger la liste avec les mêmes règles de ciblage que la cloche.
    const notifications = await chargerNotificationsMembre(context.supabase, context.userId);
    // Préparer seulement les lectures manquantes pour réduire les écritures inutiles.
    const nouvelles = notifications.filter(notification => notification.lu_le === null).map(notification => ({ notification_id: notification.id, user_id: context.userId }));
    // Ne rien écrire lorsque toutes les notifications sont déjà lues.
    if (nouvelles.length === 0) return { success: true };
    // Insérer les lectures manquantes en une seule requête PostgreSQL.
    const resultat = await context.supabase.from('notification_lectures').upsert(nouvelles, { onConflict: 'notification_id,user_id', ignoreDuplicates: true });
    // Refuser de confirmer une opération qui aurait échoué.
    if (resultat.error) throw new Error('Impossible de marquer les notifications comme lues.');
    // Confirmer la lecture groupée.
    return { success: true };
  });

// Permettre au membre de replacer une notification dans ses messages non lus.
export const markNotificationUnread = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    // Supprimer uniquement la ligne de lecture appartenant au membre connecté.
    const resultat = await context.supabase.from('notification_lectures').delete().eq('notification_id', data.id).eq('user_id', context.userId);
    // Signaler toute erreur sans exposer le détail interne de PostgreSQL.
    if (resultat.error) throw new Error('Impossible de marquer cette notification comme non lue.');
    // Confirmer la remise en non lu.
    return { success: true };
  });

// Charger toutes les notifications pour leur gestion par l’administrateur.
export const adminListNotifications = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Vérifier le rôle avant de transmettre les messages destinés aux autres fonctions.
    const controle = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    // Refuser tout accès de gestion à un membre non administrateur.
    assertAdminAccess(controle.data, controle.error);
    // Lire les notifications actives et archivées ainsi que l’existence de ciblages individuels.
    const [notifications, individuelles] = await Promise.all([
      // La politique administrateur permet ici la gestion de tous les messages.
      context.supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(200),
      // Cette lecture sert uniquement à distinguer les alertes SSI des diffusions par rôle.
      context.supabase.from('notification_destinataires').select('notification_id'),
    ]);
    // Ne pas retourner une administration incomplète en cas d’erreur.
    if (notifications.error || individuelles.error) throw new Error('Gestion des notifications indisponible.');
    // Indexer les notifications qui possèdent des destinataires individuels.
    const cibles = new Set((individuelles.data ?? []).map(ligne => ligne.notification_id));
    // Normaliser les valeurs affichées sans transmettre de liste de comptes destinataires.
    const resultat: NotificationAdmin[] = (notifications.data ?? []).map(notification => ({
      id: notification.id,
      titre: notification.titre,
      message: notification.message,
      categorie: notification.categorie,
      priorite: (notification.priorite === 'importante' ? 'importante' : 'normale') as PrioriteNotification,
      lien: notification.lien,
      created_at: notification.created_at,
      lu_le: null,
      tous: notification.tous,
      roles_cibles: notification.roles_cibles,
      updated_at: notification.updated_at,
      deleted_at: notification.deleted_at,
      ciblage_individuel: cibles.has(notification.id),
    }));
    // Retourner la liste prête pour les onglets actifs et corbeille.
    return resultat;
  });

// Créer une notification manuelle après validation du contenu et des destinataires.
export const adminCreateNotification = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(notificationFormSchema)
  .handler(async ({ data, context }) => {
    // Vérifier systématiquement le rôle, même si la page est déjà protégée.
    const controle = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    // Interdire la création directe à tout autre membre connecté.
    assertAdminAccess(controle.data, controle.error);
    // Enregistrer les champs validés en attribuant la paternité au compte connecté.
    const resultat = await context.supabase.from('notifications').insert({
      titre: data.titre,
      message: data.message,
      categorie: data.categorie,
      priorite: data.priorite,
      lien: data.lien || null,
      tous: data.tous,
      roles_cibles: data.tous ? [] : data.roles_cibles,
      cree_par: context.userId,
    }).select('id').single();
    // Transformer toute erreur en message compréhensible sans révéler le schéma interne.
    if (resultat.error) throw new Error('Création de la notification impossible.');
    // Retourner l’identifiant créé pour confirmer l’enregistrement.
    return resultat.data;
  });

// Modifier une notification existante sans changer sa paternité ni sa date de création.
export const adminUpdateNotification = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  // Combiner le schéma affiné avec l’identifiant sans perdre la validation des destinataires.
  .inputValidator(notificationFormSchema.and(z.object({ id: z.string().uuid() })))
  .handler(async ({ data, context }) => {
    // Contrôler le rôle avant toute modification.
    const controle = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    // Refuser l’opération aux autres responsables.
    assertAdminAccess(controle.data, controle.error);
    // Extraire l’identifiant pour ne pas l’inclure dans les colonnes modifiées.
    const { id, ...champs } = data;
    // Empêcher le changement des destinataires protégés d’une alerte sociale automatique.
    const originale = await context.supabase.from('notifications').select('regle_code').eq('id', id).single();
    // Les textes des futures alertes sociales sont modifiés dans leurs réglages dédiés.
    if (originale.error || originale.data.regle_code === 'ssi') throw new Error('Modifiez les futures alertes SSI depuis les réglages automatiques.');
    // Mettre à jour le contenu et le ciblage avec une date de modification réelle.
    const resultat = await context.supabase.from('notifications').update({
      titre: champs.titre,
      message: champs.message,
      categorie: champs.categorie,
      priorite: champs.priorite,
      lien: champs.lien || null,
      tous: champs.tous,
      roles_cibles: champs.tous ? [] : champs.roles_cibles,
      updated_at: new Date().toISOString(),
    }).eq('id', id).select('id').single();
    // Signaler un identifiant introuvable ou une modification refusée.
    if (resultat.error) throw new Error('Modification de la notification impossible.');
    // Confirmer la sauvegarde.
    return resultat.data;
  });

// Placer une notification dans la corbeille sans perdre immédiatement son contenu.
export const adminArchiveNotification = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    // Vérifier le droit d’administration avant l’archivage.
    const controle = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    // Refuser l’archivage aux non-administrateurs.
    assertAdminAccess(controle.data, controle.error);
    // Enregistrer la date d’archivage qui lance le délai de conservation de trente jours.
    const resultat = await context.supabase.from('notifications').update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', data.id).is('deleted_at', null).select('id').single();
    // Ne pas confirmer une notification déjà absente ou déjà archivée.
    if (resultat.error) throw new Error('Archivage de la notification impossible.');
    // Confirmer la mise à la corbeille.
    return { success: true };
  });

// Restaurer une notification archivée auprès de ses destinataires initiaux.
export const adminRestoreNotification = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    // Vérifier le droit d’administration avant la restauration.
    const controle = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    // Refuser la restauration aux non-administrateurs.
    assertAdminAccess(controle.data, controle.error);
    // Effacer uniquement la date d’archivage pour conserver l’historique et les lectures.
    const resultat = await context.supabase.from('notifications').update({ deleted_at: null, updated_at: new Date().toISOString() }).eq('id', data.id).not('deleted_at', 'is', null).select('id').single();
    // Signaler toute restauration impossible.
    if (resultat.error) throw new Error('Restauration de la notification impossible.');
    // Confirmer la remise en ligne interne.
    return { success: true };
  });

// Supprimer définitivement une notification arrivée au terme des trente jours de corbeille.
export const adminPurgeNotification = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    // Vérifier le rôle avant la suppression irréversible.
    const controle = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    // Refuser toute suppression par un autre rôle.
    assertAdminAccess(controle.data, controle.error);
    // La politique PostgreSQL exige également une date d’archivage vieille d’au moins trente jours.
    const resultat = await context.supabase.from('notifications').delete().eq('id', data.id).select('id').maybeSingle();
    // Expliquer le délai sans exposer les détails de la politique de sécurité.
    if (resultat.error || !resultat.data) throw new Error('La suppression définitive est possible après 30 jours dans la corbeille.');
    // Confirmer la suppression définitive.
    return { success: true };
  });

// Charger les réglages automatiques avec les droits de l’administrateur connecté.
export const adminListNotificationRules = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  // Refuser les lectures à toute autre fonction, même lors d’un appel direct.
  const controle = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  assertAdminAccess(controle.data, controle.error);
  // Lire les réglages conservés dans PostgreSQL, sans configuration locale parallèle.
  const resultat = await context.supabase.from('notification_regles').select('*').order('code');
  if (resultat.error) throw new Error('Réglages des alertes indisponibles.');
  // Valider les valeurs avant de les transmettre aux formulaires.
  return resultat.data.map(regle => ({ ...notificationRegleSchema.parse(regle), libelle: regle.libelle })) satisfies NotificationRegle[];
});

// Sauvegarder l’activation, les textes et les destinataires autorisés d’un événement.
export const adminSaveNotificationRule = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(notificationRegleSchema).handler(async ({ data, context }) => {
  // Contrôler le rôle réel avant toute écriture des réglages.
  const controle = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  assertAdminAccess(controle.data, controle.error);
  // Ne pas modifier le code ni le libellé technique du raccordement existant.
  const { code, ...champs } = data;
  const resultat = await context.supabase.from('notification_regles').update({ ...champs, updated_at: new Date().toISOString() }).eq('code', code).select('code').single();
  if (resultat.error) throw new Error('Enregistrement des réglages impossible.');
  return { success: true };
});
