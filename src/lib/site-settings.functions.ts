import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { assertAdminAccess } from './admin-access';
import { siteSettingsSchema } from './site-settings';
import { privateAccess } from './private-navigation';

export const getPrivateNavigation = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [roles, assignments, profile, ssi] = await Promise.all([
    context.supabase.from('user_roles').select('role').eq('user_id', context.userId).limit(20),
    context.supabase.from('unit_assignments').select('unit_code').eq('user_id', context.userId).limit(20),
    context.supabase.from('profiles').select('nom, prenom').eq('id', context.userId).maybeSingle(),
    context.supabase.rpc('can_access_ssi'),
  ]);
  if (roles.error || assignments.error || profile.error || ssi.error) throw new Error('Navigation indisponible.');
  const roleList = roles.data.map(r => r.role);
  return { name: `${profile.data?.prenom ?? ''} ${profile.data?.nom ?? ''}`.trim(), roles: roleList,
    access: privateAccess(roleList, assignments.data.map(a => a.unit_code), ssi.data === true) };
});

export const getSiteSettings = createServerFn({ method: 'GET' }).handler(async () => {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Coordonnées indisponibles.');
  const client = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
    headers.set('apikey', key);
    return fetch(input, { ...init, headers });
  } } });
  const { data, error } = await client.from('site_parametres_globaux').select('adresse, telephone, whatsapp, email').eq('id', 1).single();
  if (error) throw new Error('Coordonnées indisponibles.');
  return data;
});

export const saveSiteSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(siteSettingsSchema).handler(async ({ data, context }) => {
    const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    assertAdminAccess(check.data, check.error);
    const result = await context.supabase.from('site_parametres_globaux').update({ ...data, updated_at: new Date().toISOString() }).eq('id', 1).select('id').single();
    if (result.error) throw new Error('Enregistrement des paramètres impossible.');
    return { success: true };
  });