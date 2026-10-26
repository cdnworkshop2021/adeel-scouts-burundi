import { describe, expect, it } from 'vitest';
import { allowedUnits, canManageUnit } from '@/lib/units';
describe('Accès aux unités', () => {
  it('limite le responsable à son unité', () => { expect(allowedUnits(['responsable_unite'], ['meute']).map(u => u.code)).toEqual(['meute']); expect(canManageUnit(['responsable_unite'], ['meute'], 'troupe')).toBe(false); });
  it('refuse les responsables sans affectation', () => { expect(allowedUnits(['responsable_unite'], [])).toEqual([]); });
  it('donne une vue globale au Chef de Groupe et à la Maîtrise', () => { for (const role of ['chef_groupe','maitre','admin']) expect(allowedUnits([role], []).map(u => u.code)).toEqual(['meute','troupe','grappe','route']); });
  it('permet au CDE de tout consulter sans accorder de gestion', () => { expect(allowedUnits(['cde'], [])).toHaveLength(4); expect(canManageUnit(['cde'], [], 'meute')).toBe(false); });
  it('n’ouvre pas le registre aux comptes sans rôle ou aux soins seuls', () => { expect(allowedUnits([], ['meute'])).toEqual([]); expect(allowedUnits(['soins'], [])).toEqual([]); });
});