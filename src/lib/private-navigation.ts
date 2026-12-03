import { allowedUnits } from './units';

export function privateAccess(roles: string[], assignments: string[], ssi: boolean) {
  return {
    units: allowedUnits(roles, assignments).length > 0,
    finances: roles.some(r => ['admin', 'chef_groupe', 'maitre', 'cde', 'tresorier'].includes(r)),
    ssi,
    content: roles.some(r => ['admin', 'chef_groupe'].includes(r)),
    administration: roles.includes('admin'),
    settings: roles.includes('admin'),
  };
}