// Importer les outils de vérification automatisée du projet.
import { describe, expect, it } from 'vitest';
// Tester les mêmes contrôles que la signature publique des photographies.
import { mediaPathsSchema, publishedMediaPaths } from '@/lib/media-access';

// Vérifier que les visiteurs n'obtiennent que des chemins réellement publiés.
describe('Autorisations des médias publics', () => {
  // Une photo publiée reste accessible, sans donner accès aux brouillons ni aux justificatifs SSI.
  it('écarte les chemins privés et non publiés de la demande', () => {
    // Demander à la fois un média public et deux chemins non autorisés.
    const requested = ['galerie/publique.jpg', 'galerie/masquee.jpg', 'public/justificatif.pdf'];
    // Seul le média vérifié par une lecture publique peut être signé.
    expect(publishedMediaPaths(requested, ['galerie/publique.jpg', null])).toEqual(['galerie/publique.jpg']);
  });
  // L'absence d'une publication vérifiée doit refuser toute signature.
  it('refuse toute signature si aucun contenu public ne référence le fichier', () => {
    // Un chemin fourni par le navigateur ne constitue jamais une autorisation.
    expect(publishedMediaPaths(['galerie/privee.jpg'], [])).toEqual([]);
  });
  // Empêcher les adresses externes et les remontées hors du répertoire de stockage.
  it('rejette les chemins externes et les traversées de répertoire', () => {
    // Vérifier chaque forme de chemin qui ne doit pas atteindre le stockage.
    for (const path of ['https://example.org/photo.jpg', '../ssi.pdf', '/photo.jpg']) {
      // Chaque entrée non interne doit échouer à la validation serveur.
      expect(mediaPathsSchema.safeParse([path]).success).toBe(false);
    }
  });
  // Bornage des demandes pour éviter une lecture ou une signature sans limite.
  it('accepte cent chemins internes et refuse le cent unième', () => {
    // Construire une demande correspondant exactement à la limite acceptée.
    const paths = Array.from({ length: 100 }, (_, index) => `galerie/${index}.jpg`);
    // La demande complète à la limite reste valide.
    expect(mediaPathsSchema.safeParse(paths).success).toBe(true);
    // Un fichier supplémentaire doit faire refuser la demande entière.
    expect(mediaPathsSchema.safeParse([...paths, 'galerie/extra.jpg']).success).toBe(false);
  });
});