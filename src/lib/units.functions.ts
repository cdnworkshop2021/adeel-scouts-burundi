import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { UNIT_CODES, allowedUnits, canManageUnit } from './units';
import { assertAdminAccess } from './admin-access';

export const getUnitDashboard = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [roles, assignments, members, activities, settings] = await Promise.all([
    context.supabase.from('user_roles').select('role').eq('user_id', context.userId),
    context.supabase.from('unit_assignments').select('unit_code').eq('user_id', context.userId),
    context.supabase.from('unit_members').select('id,unit_code,nom,prenom,subgroup,status,joined_on').order('nom'),
    context.supabase.from('unit_activities').select('id,unit_code,titre,activity_on,lieu').order('activity_on', { ascending: false }),
    // Réutiliser les appellations administrées depuis les paramètres pour tous les espaces de branches.
    context.supabase.from('unit_settings').select('unit_code,name,branch,subgroup_label').limit(4),
  ]);
  if (roles.error || assignments.error || members.error || activities.error || settings.error) throw new Error('Impossible de charger les unités.');
  const roleList = (roles.data ?? []).map(r => r.role);
  const assigned = (assignments.data ?? []).map(a => a.unit_code);
  return { units: allowedUnits(roleList, assigned).map(u => ({ ...u, name: settings.data?.find(s => s.unit_code === u.code)?.name ?? u.name, branch: settings.data?.find(s => s.unit_code === u.code)?.branch ?? u.branch, writable: canManageUnit(roleList, assigned, u.code) })), members: members.data ?? [], activities: activities.data ?? [] };
});

export const saveUnitMember = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid().optional(), unit_code: z.enum(UNIT_CODES), nom: z.string().trim().min(1).max(100), prenom: z.string().trim().max(100), subgroup: z.string().trim().max(100), joined_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), status: z.enum(['actif','archive']) }))
  .handler(async ({ data, context }) => {
    const { id, ...fields } = data;
    const payload = { ...fields, archived_at: fields.status === 'archive' ? new Date().toISOString() : null };
    const result = id ? await context.supabase.from('unit_members').update(payload).eq('id', id).eq('unit_code', data.unit_code).select('id').single() : await context.supabase.from('unit_members').insert(payload).select('id').single();
    if (result.error) throw new Error('Enregistrement impossible ou accès non autorisé.');
    return { success: true };
  });

export const saveUnitActivity = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ unit_code: z.enum(UNIT_CODES), titre: z.string().trim().min(1).max(150), activity_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), lieu: z.string().trim().max(150) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from('unit_activities').insert(data);
    if (error) throw new Error('Enregistrement impossible ou accès non autorisé.');
    return { success: true };
  });

export const assignUnit = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ userId: z.string().uuid(), unit: z.enum(UNIT_CODES), assigned: z.boolean() }))
  .handler(async ({ data, context }) => {
    const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    assertAdminAccess(check.data, check.error);
    const result = data.assigned ? await context.supabase.from('unit_assignments').upsert({ user_id: data.userId, unit_code: data.unit }, { onConflict: 'user_id,unit_code' }) : await context.supabase.from('unit_assignments').delete().eq('user_id', data.userId).eq('unit_code', data.unit);
    if (result.error) throw new Error('Affectation impossible.');
    return { success: true };
  });