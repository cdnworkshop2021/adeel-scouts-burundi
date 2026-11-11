import { describe, it, expect } from 'vitest';
import { masquerDonnees } from '@/lib/ssi-anonymat';
describe('masquerDonnees', () => {
  it('masque e-mails et numéros de téléphone', () => {
    const r = masquerDonnees('Contact a.b@mail.com ou +257 71 920 034');
    expect(r).not.toContain('a.b@mail.com'); expect(r).not.toContain('920');
  });
});
