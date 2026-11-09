import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { dossierSchema } from './ssi';

export const getSSIAccess = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const result = await context.supabase.rpc('can_access_ssi');
  if (result.error) throw new Error('Vérification SSI impossible.');
  return result.data === true;
});
export const getSSI = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const access = await context.supabase.rpc('can_access_ssi');
  if (access.error || !access.data) throw new Error('Accès réservé aux responsables SSI habilités.');
  const [campagnes, dossiers] = await Promise.all([
    context.supabase.from('ssi_campagnes').select('*').order('ouverture', { ascending: false }),
    context.supabase.from('ssi_dossiers').select('*').order('created_at', { ascending: false }),
  ]);
  if (campagnes.error || dossiers.error) throw new Error('Chargement SSI impossible.');
  return { campagnes: campagnes.data, dossiers: dossiers.data };
});
export const saveSSICampaign = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ titre: z.string().trim().min(1).max(150), evenement: z.enum(['ramadan', 'eid', 'autre']), ouverture: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), fermeture: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), externe: z.boolean(), source_ramadan: z.string().uuid().nullable() }))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from('ssi_campagnes').insert(data).select('id').single();
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const saveSSIDossier = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(dossierSchema)
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from('ssi_dossiers').insert({ ...data, matricule: data.matricule || null }).select('id').single();
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const decideSSI = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), statut: z.enum(['en_attente', 'accorde', 'en_cours', 'cloture', 'refuse']), avis: z.string().trim().max(4000) }))
  .handler(async ({ data, context }) => {
    const { id, ...fields } = data;
    const r = await context.supabase.from('ssi_dossiers').update(fields).eq('id', id).select('id').single();
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const reconduireSSI = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ campagneId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const cible = await context.supabase.from('ssi_campagnes').select('*').eq('id', data.campagneId).single();
    if (cible.error || cible.data.evenement !== 'eid' || !cible.data.source_ramadan) throw new Error('Choisissez une campagne Aïd liée au Ramadan.');
    const src = await context.supabase.from('ssi_dossiers').select('*').eq('campagne_id', cible.data.source_ramadan).in('statut', ['accorde', 'en_cours', 'cloture']);
    const deja = await context.supabase.from('ssi_dossiers').select('source_dossier').eq('campagne_id', data.campagneId);
    if (src.error || deja.error) throw new Error('Reconduction impossible.');
    const ids = new Set(deja.data.map(d => d.source_dossier));
    const rows = src.data.filter(d => !ids.has(d.id)).map(d => ({ campagne_id: data.campagneId, nom: d.nom, matricule: d.matricule, contact: d.contact, motif: d.motif, pieces: d.pieces, source_dossier: d.id, statut: 'en_attente', avis: '' }));
    if (rows.length) {
      const r = await context.supabase.from('ssi_dossiers').insert(rows);
      if (r.error) throw new Error(r.error.message);
    }
    return { nombre: rows.length };
  });
export const listSSIHabilitations = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const r = await context.supabase.from('ssi_habilitations').select('*');
  if (r.error) throw new Error('Habilitations indisponibles.');
  return r.data;
});
export const setSSIHabilitation = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ userId: z.string().uuid(), fonction: z.enum(['responsable_maitrise', 'delegue_social']).nullable() }))
  .handler(async ({ data, context }) => {
    const r = data.fonction ? await context.supabase.from('ssi_habilitations').upsert({ user_id: data.userId, fonction: data.fonction, attribue_par: context.userId }) : await context.supabase.from('ssi_habilitations').delete().eq('user_id', data.userId);
    if (r.error) throw new Error('Habilitation SSI impossible.');
    return { success: true };
  });