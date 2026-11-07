import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { ACCOUNT_ROLES, ROLE_LABELS, assertAdminAccess } from './admin-access';

export const listAccounts = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    assertAdminAccess(check.data, check.error);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const [{ data: profiles, error: profileError }, { data: roles, error: roleError }, { data: assignments, error: assignmentError }] = await Promise.all([
      context.supabase.from('profiles').select('id, nom, prenom').order('created_at'),
      context.supabase.from('user_roles').select('user_id, role'),
      context.supabase.from('unit_assignments').select('user_id, unit_code'),
    ]);
    if (profileError || roleError || assignmentError) throw new Error('Impossible de charger les comptes.');
    const emails = new Map<string, { email: string; confirmed: boolean }>();
    for (let page = 1; ; page++) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 100 });
      if (error) throw new Error('Impossible de charger les comptes.');
      for (const user of data.users) emails.set(user.id, { email: user.email ?? '', confirmed: !!user.email_confirmed_at });
      if (data.users.length < 100) break;
    }
    return (profiles ?? []).map((profile) => ({ ...profile, ...emails.get(profile.id), roles: (roles ?? []).filter(r => r.user_id === profile.id).map(r => r.role), units: (assignments ?? []).filter(a => a.user_id === profile.id).map(a => a.unit_code) }));
  });

function generatePassword(length = 14): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%*?';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => chars[b % chars.length]).join('');
}

export const createAccount = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ email: z.string().email().transform(v => v.trim().toLowerCase()), nom: z.string().trim().min(1).max(100), role: z.enum(ACCOUNT_ROLES) }))
  .handler(async ({ data, context }) => {
    const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    assertAdminAccess(check.data, check.error);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const password = generatePassword();
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password, email_confirm: true,
      user_metadata: { nom: data.nom, prenom: '' },
      app_metadata: { must_change_password: true },
    });
    if (error || !created.user) throw new Error('Création impossible. Vérifiez si ce compte existe déjà.');
    const { error: roleError } = await supabaseAdmin.from('user_roles').upsert({ user_id: created.user.id, role: data.role }, { onConflict: 'user_id,role' });
    if (roleError) throw new Error('Compte créé mais rôle non attribué. Ajoutez son rôle depuis la liste des comptes.');
    return { email: data.email, password };
  });

export const resetAccountPassword = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ userId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    assertAdminAccess(check.data, check.error);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const password = generatePassword();
    const { data: updated, error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, { password, app_metadata: { must_change_password: true } });
    if (error || !updated.user) throw new Error('Réinitialisation impossible.');
    return { email: updated.user.email ?? '', password };
  });

/** Le titulaire du compte remplace son mot de passe provisoire ; le drapeau n'est levé que côté serveur. */
export const changeTemporaryPassword = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ password: z.string().min(12).max(128) }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.auth.admin.updateUserById(context.userId, { password: data.password, app_metadata: { must_change_password: false } });
    if (error) throw new Error('Mot de passe refusé. Choisissez-en un plus robuste.');
    return { success: true };
  });

export const addAccountRole = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ userId: z.string().uuid(), role: z.enum(ACCOUNT_ROLES) }))
  .handler(async ({ data, context }) => {
    const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    assertAdminAccess(check.data, check.error);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('user_roles').upsert({ user_id: data.userId, role: data.role }, { onConflict: 'user_id,role' });
    if (error) throw new Error('Impossible d’attribuer ce rôle.');
    return { success: true };
  });
export const generateOnboardingSteps = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ nom: z.string().trim().min(1).max(100), role: z.enum(ACCOUNT_ROLES), fonction: z.string().trim().max(120).optional(), unite: z.string().trim().max(60).optional(), notes: z.string().trim().max(500).optional() }))
  .handler(async ({ data, context }) => {
    const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    assertAdminAccess(check.data, check.error);
    const { generateOnboarding } = await import('./onboarding.server');
    try {
      return { steps: await generateOnboarding({ nom: data.nom, roles: [ROLE_LABELS[data.role]], fonction: data.fonction, unite: data.unite, notes: data.notes }) };
    } catch (e) {
      console.error('onboarding', e);
      return { steps: [] as string[], error: e instanceof Error && /Crédits|sollicité|configuré/.test(e.message) ? e.message : 'Génération des étapes indisponible pour le moment.' };
    }
  });
