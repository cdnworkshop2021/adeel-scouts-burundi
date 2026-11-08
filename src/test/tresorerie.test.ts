import { describe, expect, it } from 'vitest';
import { peutSaisir, peutValider } from '@/lib/tresorerie';

describe('D9 double validation', () => {
  it('le Trésorier valide la dépense d’un autre', () => expect(peutValider(['tresorier'], 'a', 'b')).toBe(true));
  it('un membre du CDE valide la dépense d’un autre', () => expect(peutValider(['cde'], 'a', 'b')).toBe(true));
  it('l’auteur ne valide jamais sa propre dépense', () => expect(peutValider(['tresorier'], 'a', 'a')).toBe(false));
  it('l’administrateur ne valide pas', () => expect(peutValider(['admin', 'chef_groupe'], 'a', 'b')).toBe(false));
  it('un responsable d’unité peut saisir', () => expect(peutSaisir(['responsable_unite'])).toBe(true));
  it('la responsable des soins ne saisit pas', () => expect(peutSaisir(['soins'])).toBe(false));
});
