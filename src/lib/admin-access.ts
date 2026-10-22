import type { Database } from '@/integrations/supabase/types';

export const ACCOUNT_ROLES = ['admin', 'chef_groupe', 'maitre', 'cde', 'tresorier', 'responsable_unite', 'soins'] as const;
export type AccountRole = Database['public']['Enums']['app_role'];
export const ROLE_LABELS: Record<AccountRole, string> = {
  admin: 'Administrateur', chef_groupe: 'Chef de Groupe', maitre: 'Maîtrise',
  cde: 'Conseil des Dirigeants (CDE)', tresorier: 'Trésorier',
  responsable_unite: "Responsable d’unité", soins: 'Responsable des soins',
};

export function assertAdminAccess(isAdmin: boolean | null, error: unknown) {
  if (error || isAdmin !== true) throw new Error('Accès réservé aux administrateurs.');
}