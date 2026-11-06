export const DELAI_CORBEILLE_JOURS = 30;

/** Nombre de jours avant la suppression définitive d'un élément mis à la corbeille. */
export function joursRestants(deletedAt: string, now: Date = new Date()): number {
  const ecoule = (now.getTime() - new Date(deletedAt).getTime()) / 86_400_000;
  return Math.max(0, Math.ceil(DELAI_CORBEILLE_JOURS - ecoule));
}
