// Importer le validateur des données provenant de PostgreSQL.
import { z } from 'zod';
// Réutiliser les droits existants plutôt que créer un rôle de super-administrateur.
import { allowedUnits, canManageUnit, UNIT_CODES } from './units';
// Réutiliser la séparation existante entre lecture financière et saisie.
import { privateAccess } from './private-navigation';

// Garantir les douze clés attendues sans convertir un accès refusé en chiffre zéro.
const count = z.number().int().nonnegative().nullable();
// Préserver les montants entiers même lorsqu'ils dépassent la précision de JavaScript.
const amount = z.string().regex(/^\d+$/).nullable();
// Valider toute la synthèse avant son affichage dans l'espace privé.
export const cockpitSchema = z.object({
  // Conserver la date serveur et le jour civil du Burundi.
  updated_at: z.string(), today: z.string(), actionable_expenses: count,
  // Valider les indicateurs des effectifs, des finances et du SSI.
  metrics: z.object({ members_total: count, meute: count, troupe: count, grappe: count, route: count,
    expenses_total: count, approved_amount: amount, pending_expenses: count, pending_amount: amount,
    ssi_total: count, ssi_open: count, ssi_closed: count }),
  // Valider chaque carte de branche avec ses réglages administrés.
  branches: z.array(z.object({ code: z.enum(UNIT_CODES), name: z.string(), branch: z.string(), subgroup_label: z.string(),
    leader_name: z.string(), members: z.number(), subgroups: z.number(), upcoming: z.number(), recent_activity: z.string().nullable() })),
  // Valider uniquement les informations nécessaires au calendrier affiché.
  activities: z.array(z.object({ id: z.string().uuid(), unit_code: z.enum(UNIT_CODES), titre: z.string(), activity_on: z.string(), lieu: z.string(), status: z.string() })),
});
// Exposer le type contrôlé aux composants du cockpit.
export type CockpitSnapshot = z.infer<typeof cockpitSchema>;

// Limiter la configuration aux champs de présentation, jamais aux droits d'accès.
export const branchSettingsSchema = z.object({
  // Les codes restent compatibles avec les membres et activités existants.
  unit_code: z.enum(UNIT_CODES),
  // Les appellations sont modifiables dans l'interface des paramètres.
  name: z.string().trim().min(1).max(80), branch: z.string().trim().min(1).max(80),
  // Le nom affiché du responsable n'attribue aucune permission technique.
  subgroup_label: z.string().trim().min(1).max(80), leader_name: z.string().trim().max(150),
});

// Établir les huit capacités à partir des rôles et affectations authentifiés.
export function cockpitActions(roles: string[], assignments: string[], ssi: boolean) {
  // Reprendre la navigation autorisée pour la consultation et le SSI.
  const access = privateAccess(roles, assignments, ssi);
  // Déterminer les branches réellement gérables par ce responsable.
  const writable = allowedUnits(roles, assignments).filter(unit => canManageUnit(roles, assignments, unit.code));
  // Ne pas annoncer des modules futurs comme des fonctionnalités opérationnelles.
  return { register: writable.length > 0, members: access.units, activity: writable.length > 0,
    attendance: false, expense: roles.includes('tresorier'), validate: roles.some(role => ['tresorier', 'cde'].includes(role)),
    ssi: access.ssi, reports: false, writable: writable.map(unit => unit.code) };
}

// Formater un montant PostgreSQL sans perte de précision ni conversion en nombre flottant.
export function cockpitBIF(value: string) {
  // Utiliser les conventions françaises et la devise réelle du Groupe.
  return `${new Intl.NumberFormat('fr-FR').format(BigInt(value))} BIF`;
}