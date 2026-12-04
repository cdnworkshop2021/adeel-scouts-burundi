// Utiliser le cache partagé du projet pour charger les données du cockpit.
import { queryOptions } from '@tanstack/react-query';
// Importer les fonctions privées qui vérifient la connexion côté serveur.
import { getCockpit, getBranchSettings } from './cockpit.functions';
// Actualiser au retour sur le cockpit et chaque minute tant que la page est visible.
export const cockpitOptions = queryOptions({ queryKey: ['cockpit'], queryFn: () => getCockpit(), staleTime: 0, refetchInterval: 60_000, retry: false });
// Partager les réglages avec la page des paramètres sans cache persistant obsolète.
export const branchSettingsOptions = queryOptions({ queryKey: ['branch-settings'], queryFn: () => getBranchSettings(), staleTime: 0 });