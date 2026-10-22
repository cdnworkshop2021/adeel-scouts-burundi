import { describe, expect, it } from 'vitest';
import { assertAdminAccess } from '@/lib/admin-access';

describe('Administration réservée', () => {
  it('autorise un rôle admin vérifié', () => {
    expect(() => assertAdminAccess(true, null)).not.toThrow();
  });
  it('refuse un compte sans rôle admin', () => {
    expect(() => assertAdminAccess(false, null)).toThrow('Accès réservé');
  });
  it('refuse une vérification de rôle en erreur', () => {
    expect(() => assertAdminAccess(true, new Error('network'))).toThrow('Accès réservé');
  });
});