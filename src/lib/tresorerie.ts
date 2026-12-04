export const VALIDATEUR_ROLES = ['tresorier', 'cde'] as const;
export const LECTURE_ROLES = ['admin', 'chef_groupe', 'maitre', 'cde', 'tresorier'] as const;
export const STATUTS: Record<string, string> = { en_attente: 'En attente', validee: 'Validée', rejetee: 'Rejetée' };

export function peutSaisir(roles: string[]) {
  // Seul le Trésorier saisit les dépenses ; les autres lecteurs conservent leur consultation.
  return roles.includes('tresorier');
}
/** D9 : seul le Trésorier ou un membre du CDE valide, et jamais l'auteur de la dépense. */
export function peutValider(roles: string[], userId: string, auteurId: string) {
  return roles.some(r => (VALIDATEUR_ROLES as readonly string[]).includes(r)) && userId !== auteurId;
}
export function formatBIF(montant: number) {
  return `${new Intl.NumberFormat('fr-FR').format(montant)} BIF`;
}
