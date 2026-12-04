// Définir les lectures et mises à jour de l'espace privé.
import { createServerFn } from '@tanstack/react-start';
// Valider le jeton de connexion avant toute lecture d'indicateurs.
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
// Vérifier les droits administratifs sans client privilégié.
import { assertAdminAccess } from './admin-access';
// Réutiliser les validations et capacités du cockpit.
import { cockpitSchema, cockpitActions, branchSettingsSchema } from './cockpit';

// Retourner une synthèse strictement limitée au périmètre de la personne connectée.
export const getCockpit = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  // Lire en parallèle cinq requêtes au maximum avec les droits réels de l'utilisateur.
  const [snapshot, profile, roles, assignments, ssi] = await Promise.all([
    // Les agrégats PostgreSQL restent soumis à la sécurité ligne par ligne.
    context.supabase.rpc('cockpit_snapshot'),
    // Le profil affiché appartient au titulaire de la session.
    context.supabase.from('profiles').select('nom,prenom').eq('id', context.userId).maybeSingle(),
    // Les rôles sont lus dans leur table protégée, jamais depuis le formulaire.
    context.supabase.from('user_roles').select('role').eq('user_id', context.userId).limit(20),
    // Les affectations limitent les actions aux seules unités autorisées.
    context.supabase.from('unit_assignments').select('unit_code').eq('user_id', context.userId).limit(20),
    // La Maîtrise ne reçoit pas automatiquement l'accès SSI.
    context.supabase.rpc('can_access_ssi'),
  ]);
  // Ne pas afficher une synthèse incomplète comme un résultat exact.
  if (snapshot.error || profile.error || roles.error || assignments.error || ssi.error) throw new Error('Le tableau de bord est momentanément indisponible.');
  // Vérifier la forme des agrégats avant de transmettre les valeurs à l'écran.
  const data = cockpitSchema.parse(snapshot.data);
  // Calculer les actions à partir des seuls rôles authentifiés.
  const roleList = (roles.data ?? []).map(row => row.role);
  // Ne transmettre que l'adresse du titulaire, jamais celle d'un autre compte.
  const email = typeof context.claims['email'] === 'string' ? context.claims['email'] : '';
  // Renvoyer une structure sérialisable avec ses droits et ses chiffres réels.
  return { ...data, name: `${profile.data?.prenom ?? ''} ${profile.data?.nom ?? ''}`.trim(), email, roles: roleList,
    actions: cockpitActions(roleList, (assignments.data ?? []).map(row => row.unit_code), ssi.data === true) };
});

// Charger les réglages des cartes uniquement dans l'espace administrateur.
export const getBranchSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  // Vérifier le rôle réel avant de lire les paramètres de toutes les branches.
  const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  // Refuser les responsables non administrateurs, même en appel direct.
  assertAdminAccess(check.data, check.error);
  // Charger les quatre configurations sans données de membres.
  const result = await context.supabase.from('unit_settings').select('unit_code,name,branch,subgroup_label,leader_name').order('unit_code').limit(4);
  // Renvoyer un message compréhensible en cas de problème.
  if (result.error) throw new Error('Réglages des branches indisponibles.');
  // Valider les réglages selon le même schéma que la sauvegarde.
  return result.data.map(row => branchSettingsSchema.parse(row));
});

// Enregistrer les appellations depuis les paramètres sans toucher aux affectations.
export const saveBranchSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  // Refuser les champs de permission et les valeurs de présentation invalides.
  .inputValidator(branchSettingsSchema)
  // Vérifier les autorisations sur chaque sauvegarde.
  .handler(async ({ data, context }) => {
    // Lire le rôle administratif depuis la session authentifiée.
    const check = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    // Interdire la modification aux non-administrateurs.
    assertAdminAccess(check.data, check.error);
    // Mettre à jour seulement la configuration existante, sans supprimer ni créer de branche.
    const result = await context.supabase.from('unit_settings').update({ ...data, updated_at: new Date().toISOString() }).eq('unit_code', data.unit_code).select('unit_code').single();
    // Les politiques PostgreSQL constituent une seconde barrière d'autorisation.
    if (result.error) throw new Error('Enregistrement de la branche impossible.');
    // Confirmer la sauvegarde pour permettre l'actualisation du cockpit.
    return { success: true };
  });