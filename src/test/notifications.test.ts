// Importer le moteur de tests utilisé par les autres règles du projet.
import { describe, expect, it } from 'vitest';
// Importer les règles de ciblage et de validation à vérifier.
import { notificationFormSchema, notificationPourMembre, nombreNotificationsNonLues, notificationRegleSchema } from '@/lib/notifications';
// Importer le type officiel des rôles pour construire des exemples valides.
import type { AccountRole } from '@/lib/admin-access';

// Préparer une notification ciblée valide pour les différents tests.
const notificationCDE = { tous: false, roles_cibles: ['cde'] as AccountRole[] };

// Vérifier séparément chaque règle métier du module de notifications.
describe('Notifications internes ADEEL', () => {
  // Vérifier qu’une alerte par rôle n’apparaît que dans les cloches concernées.
  it('limite une alerte au rôle ciblé', () => {
    // Le CDE fait partie des destinataires.
    expect(notificationPourMembre(notificationCDE, ['cde'], false)).toBe(true);
    // Le responsable d’unité ne reçoit pas cette alerte financière ou administrative.
    expect(notificationPourMembre(notificationCDE, ['responsable_unite'], false)).toBe(false);
  });

  // Vérifier qu’une annonce générale atteint aussi un compte sans rôle particulier.
  it('diffuse une annonce générale à tous les comptes', () => {
    // La diffusion générale ne dépend pas d’un rôle.
    expect(notificationPourMembre({ tous: true, roles_cibles: [] }, [], false)).toBe(true);
  });

  // Vérifier le ciblage individuel utilisé pour les habilitations SSI.
  it('respecte un destinataire individuel habilité', () => {
    // Le destinataire explicite reçoit l’alerte même sans rôle cible dans le tableau.
    expect(notificationPourMembre({ tous: false, roles_cibles: [] }, ['maitre'], true)).toBe(true);
  });

  // Vérifier qu’une notification manuelle ne peut pas être créée sans destinataire.
  it('refuse une diffusion sans rôle et sans diffusion générale', () => {
    // Construire le formulaire incomplet à refuser.
    const resultat = notificationFormSchema.safeParse({ titre: 'Information', message: 'Message interne', categorie: 'general', priorite: 'normale', lien: '', tous: false, roles_cibles: [] });
    // La validation doit échouer avant toute écriture PostgreSQL.
    expect(resultat.success).toBe(false);
  });

  // Vérifier que seuls les liens internes sont acceptés dans une notification.
  it('refuse un lien externe dans une notification', () => {
    // Construire une annonce par ailleurs valide mais contenant un lien externe.
    const resultat = notificationFormSchema.safeParse({ titre: 'Information', message: 'Message interne', categorie: 'general', priorite: 'normale', lien: 'https://example.com', tous: true, roles_cibles: [] });
    // Le lien externe doit être refusé pour éviter une redirection non maîtrisée.
    expect(resultat.success).toBe(false);
  });

  // Vérifier le compteur de la cloche avec des lectures concrètes.
  it('compte uniquement les notifications sans date de lecture', () => {
    // Deux messages sur trois sont non lus dans cet exemple.
    expect(nombreNotificationsNonLues([{ lu_le: null }, { lu_le: '2026-12-08T08:00:00Z' }, { lu_le: null }])).toBe(2);
  });

  // Vérifier qu’un lien ambigu ne peut pas quitter l’origine de l’application.
  it('refuse les chemins interprétables comme un domaine externe', () => {
    const base = { titre: 'Information', message: 'Message interne', categorie: 'general', priorite: 'normale', tous: true, roles_cibles: [] };
    for (const lien of ['//example.com', '/\\example.com', '/%5cexample.com']) {
      expect(notificationFormSchema.safeParse({ ...base, lien }).success).toBe(false);
    }
  });

  // Maintenir l’absence d’accès financier pour les responsables d’unité.
  it('interdit le ciblage financier du responsable d’unité', () => {
    expect(notificationRegleSchema.safeParse({ code: 'depense', actif: true, titre: 'Dépense', message: 'À vérifier', priorite: 'importante', roles_cibles: ['responsable_unite'] }).success).toBe(false);
    expect(notificationRegleSchema.safeParse({ code: 'depense', actif: true, titre: 'Dépense', message: 'À vérifier', priorite: 'importante', roles_cibles: ['tresorier', 'cde'] }).success).toBe(true);
  });

  // Les habilitations SSI ne peuvent pas être remplacées par un simple rôle de Maîtrise.
  it('réserve les alertes SSI aux capacités protégées', () => {
    expect(notificationRegleSchema.safeParse({ code: 'ssi', actif: true, titre: 'SSI', message: 'À vérifier', priorite: 'importante', roles_cibles: ['maitre'] }).success).toBe(false);
    expect(notificationRegleSchema.safeParse({ code: 'ssi', actif: true, titre: 'SSI', message: 'À vérifier', priorite: 'importante', roles_cibles: [] }).success).toBe(true);
  });

  // Conserver les deux événements supplémentaires choisis par l’administration.
  it('accepte les événements d’activités et de changements de rôles sans ciblage global', () => {
    for (const code of ['activite', 'role']) {
      expect(notificationRegleSchema.safeParse({ code, actif: true, titre: 'Événement', message: 'À consulter', priorite: 'normale', roles_cibles: [] }).success).toBe(true);
      expect(notificationRegleSchema.safeParse({ code, actif: true, titre: 'Événement', message: 'À consulter', priorite: 'normale', roles_cibles: ['responsable_unite'] }).success).toBe(false);
    }
  });
});
