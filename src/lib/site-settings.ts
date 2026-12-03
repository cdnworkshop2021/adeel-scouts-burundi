import { z } from 'zod';

export const siteSettingsSchema = z.object({
  adresse: z.string().trim().max(500),
  telephone: z.string().trim().max(40),
  whatsapp: z.string().trim().max(40).refine(v => !v || /^\+?[\d\s()-]{6,40}$/.test(v), 'Numéro WhatsApp invalide.'),
  email: z.union([z.literal(''), z.string().trim().email().max(254)]),
});
export type SiteSettings = z.infer<typeof siteSettingsSchema>;