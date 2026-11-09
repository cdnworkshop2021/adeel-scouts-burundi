import { describe, expect, it } from 'vitest';
import { dossierSchema, peutAccederSSI, peutOuvrirCampagneExterne, peutReconduire } from '@/lib/ssi';

describe('SSI — règles validées', () => {
  it('le Chef de Groupe consulte les dossiers', () => expect(peutAccederSSI(['chef_groupe'], false)).toBe(true));
  it('le CDE consulte les dossiers', () => expect(peutAccederSSI(['cde'], false)).toBe(true));
  it('la Maîtrise non habilitée est exclue', () => expect(peutAccederSSI(['maitre'], false)).toBe(false));
  it('le responsable ou délégué social habilité a accès', () => expect(peutAccederSSI(['maitre'], true)).toBe(true));
  it('le responsable d’unité est exclu même avec une habilitation isolée', () => expect(peutAccederSSI(['responsable_unite'], true)).toBe(false));
  it('l’administration technique ne consulte pas les dossiers sans rôle opérationnel', () => expect(peutAccederSSI(['admin'], false)).toBe(false));
  it('la troisième campagne externe reste possible', () => expect(peutOuvrirCampagneExterne(2)).toBe(true));
  it('la quatrième campagne externe est interdite', () => expect(peutOuvrirCampagneExterne(3)).toBe(false));
  it('un dossier Ramadan retenu peut être reconduit à l’Aïd', () => expect(peutReconduire('ramadan', 'eid', 'accorde')).toBe(true));
  it('un dossier Ramadan refusé ne peut être reconduit', () => expect(peutReconduire('ramadan', 'eid', 'refuse')).toBe(false));
  it('les pièces justificatives sont obligatoires', () => {
    const d = { campagne_id: '11111111-1111-4111-8111-111111111111', nom: 'Membre', matricule: 'ADEEL-001', contact: 'Contact', motif: 'Uniforme', pieces: [] };
    expect(dossierSchema.safeParse(d).success).toBe(false);
    expect(dossierSchema.safeParse({ ...d, pieces: ['prive/preuve.pdf'] }).success).toBe(true);
  });
});