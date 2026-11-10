import { describe, expect, it } from 'vitest';
import { demandePubliqueSchema, validerPieces, campagnePubliqueOuverte } from '@/lib/ssi-public';
describe('Demandes publiques SSI', () => {
  const c = { externe: true, ouverture: '2026-11-10', fermeture: '2026-11-12' };
  it('ouvre seulement pendant la campagne', () => {
    expect(campagnePubliqueOuverte(c, '2026-11-10')).toBe(true);
    expect(campagnePubliqueOuverte(c, '2026-11-09')).toBe(false);
    expect(campagnePubliqueOuverte(c, '2026-11-13')).toBe(false);
  });
  it('ne publie pas les campagnes internes', () => expect(campagnePubliqueOuverte({ ...c, externe: false }, '2026-11-10')).toBe(false));
  it('refuse une demande sans justificatif', () => expect(validerPieces([])).toBe(false));
  it('accepte un PDF et refuse un autre format', () => {
    expect(validerPieces([{ size: 100, type: 'application/pdf' }])).toBe(true);
    expect(validerPieces([{ size: 100, type: 'text/html' }])).toBe(false);
  });
  it('valide les champs et refuse le piège anti-robot rempli', () => {
    const d = { campagne_id: '11111111-1111-4111-8111-111111111111', nom: 'Demandeur', contact: 'Contact', motif: 'Aide', website: '' };
    expect(demandePubliqueSchema.safeParse(d).success).toBe(true);
    expect(demandePubliqueSchema.safeParse({ ...d, website: 'robot' }).success).toBe(false);
  });
});