import { z } from 'zod';

export const demandePubliqueSchema = z.object({
  campagne_id: z.string().uuid(),
  nom: z.string().trim().min(1, 'Indiquez votre nom.').max(150),
  contact: z.string().trim().min(1, 'Indiquez un contact.').max(150),
  motif: z.string().trim().min(1, 'Précisez votre demande.').max(4000),
  website: z.string().max(0),
});
export const MAX_TOTAL = 12 * 1024 * 1024;
export function validerPieces(files: { size: number; type: string }[]) {
  return files.length >= 1 && files.length <= 5 && files.every(f => f.size > 0 && f.size <= 10 * 1024 * 1024 && ['application/pdf', 'image/jpeg', 'image/png'].includes(f.type)) && files.reduce((n, f) => n + f.size, 0) <= MAX_TOTAL;
}
export function campagnePubliqueOuverte(c: { externe: boolean; ouverture: string; fermeture: string }, jour: string) {
  return c.externe && c.ouverture <= jour && c.fermeture >= jour;
}