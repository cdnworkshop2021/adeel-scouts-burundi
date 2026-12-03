import { describe, it, expect } from 'vitest';
import { privateAccess } from '@/lib/private-navigation';
import { siteSettingsSchema } from '@/lib/site-settings';

describe('Menu privé et paramètres', () => {
  it('exclut le responsable d’unité seul de la trésorerie', () => {
    expect(privateAccess(['responsable_unite'], ['meute'], false).finances).toBe(false);
  });
  it('affiche uniquement les unités affectées au responsable', () => {
    expect(privateAccess(['responsable_unite'], [], false).units).toBe(false);
    expect(privateAccess(['responsable_unite'], ['meute'], false).units).toBe(true);
  });
  it('respecte l’habilitation SSI et non le seul rôle Maîtrise', () => {
    expect(privateAccess(['maitre'], [], false).ssi).toBe(false);
    expect(privateAccess(['maitre'], [], true).ssi).toBe(true);
  });
  it('réserve les paramètres globaux aux administrateurs existants', () => {
    expect(privateAccess(['admin'], [], false).settings).toBe(true);
    expect(privateAccess(['chef_groupe'], [], true).settings).toBe(false);
  });
  it('conserve les accès financiers de la Maîtrise, du Chef et du CDE', () => {
    for (const role of ['maitre', 'chef_groupe', 'cde']) expect(privateAccess([role], [], false).finances).toBe(true);
  });
  it('refuse des coordonnées mal formées', () => {
    expect(siteSettingsSchema.safeParse({ adresse: '', telephone: '', whatsapp: 'javascript:alert(1)', email: '' }).success).toBe(false);
  });
});