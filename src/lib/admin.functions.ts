import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { ACCOUNT_ROLES, assertAdminAccess } from './admin-access';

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

export const inviteAccount = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ email: z.string().email().transform(v => v.trim().toLowerCase()), nom: z.string().trim().min(1).max(100), role: z.enum(ACCOUNT_ROLES), origin: z.string().url() }))
  .handler(async ({ data, context }) => {
    const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    assertAdminAccess(check.data, check.error);
    const { getRequest } = await import('@tanstack/react-start/server');
    const request = getRequest();
    const requestOrigin = request.headers.get('origin') ?? new URL(request.url).origin;
    if (new URL(data.origin).origin !== requestOrigin) throw new Error('Adresse de retour non autorisée.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: invited, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      data: { nom: data.nom, prenom: '' }, redirectTo: `${requestOrigin}/reset-password`,
    });
    if (error || !invited.user) throw new Error('Invitation impossible. Vérifiez si ce compte existe déjà ou réessayez plus tard.');
    const { error: roleError } = await supabaseAdmin.from('user_roles').upsert({ user_id: invited.user.id, role: data.role }, { onConflict: 'user_id,role' });
    if (roleError) throw new Error('Compte invité mais rôle non attribué. Ajoutez son rôle depuis la liste des comptes.');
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