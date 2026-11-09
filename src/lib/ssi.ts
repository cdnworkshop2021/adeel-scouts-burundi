import { z } from 'zod';

export const SSI_STATUTS = { en_attente: 'En attente', accorde: 'Accordé', en_cours: 'En cours', cloture: 'Clôturé', refuse: 'Refusé' } as const;
export function peutAccederSSI(roles: string[], habilite: boolean) {
  return roles.includes('chef_groupe') || roles.includes('cde') || (roles.includes('maitre') && habilite);
}
export function peutOuvrirCampagneExterne(nombre: number) { return nombre < 3; }
export function peutReconduire(source: string, cible: string, statut: string) {
  return source === 'ramadan' && cible === 'eid' && ['accorde', 'en_cours', 'cloture'].includes(statut);
}
export const dossierSchema = z.object({
  campagne_id: z.string().uuid(), nom: z.string().trim().min(1).max(150),
  matricule: z.string().trim().max(80), contact: z.string().trim().min(1).max(150),
  motif: z.string().trim().min(1).max(4000), pieces: z.array(z.string().min(1)).min(1),
});

export function ssiHead(title: string, description: string, prive = false) {
  return { meta: [{ title: `${title} — Groupe Scout ADEEL` }, { name: 'description', content: description }, { property: 'og:title', content: `${title} — Groupe Scout ADEEL` }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, ...(prive ? [{ name: 'robots', content: 'noindex' }] : [])] };
}