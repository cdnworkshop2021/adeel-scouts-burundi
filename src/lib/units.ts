export const UNITS = [
  { code: 'meute', name: 'La Meute', branch: 'Louveteaux', subgroup: 'Sizaine' },
  { code: 'troupe', name: 'La Troupe', branch: 'Éclaireurs', subgroup: 'Patrouille' },
  { code: 'grappe', name: 'La Grappe', branch: 'Grappe', subgroup: 'Section' },
  { code: 'route', name: 'La Route', branch: 'Routiers', subgroup: 'Équipe' },
] as const;
export const UNIT_CODES = ['meute', 'troupe', 'grappe', 'route'] as const;
export type UnitCode = typeof UNIT_CODES[number];
export function allowedUnits(roles: string[], assignments: string[]) {
  const global = roles.some(r => ['admin', 'chef_groupe', 'maitre', 'cde'].includes(r));
  return UNITS.filter(u => global || (roles.includes('responsable_unite') && assignments.includes(u.code)));
}
export function canManageUnit(roles: string[], assignments: string[], code: string) {
  return roles.some(r => ['admin', 'chef_groupe', 'maitre'].includes(r)) || (roles.includes('responsable_unite') && assignments.includes(code));
}