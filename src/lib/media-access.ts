// Importer le validateur partagé entre les demandes publiques et leurs tests.
import { z } from 'zod';

// Limiter chaque demande à cent chemins internes, sans traversée de répertoire.
export const mediaPathsSchema = z.array(z.string().min(1).max(512).refine(
  // Refuser les adresses externes, les chemins absolus et les segments de remontée.
  path => !path.startsWith('/') && !path.includes('://') && !path.split('/').includes('..'),
)).max(100);

// Ne conserver que les chemins demandés dont la publication a été vérifiée en base.
export function publishedMediaPaths(requested: string[], published: (string | null)[]): string[] {
  // Construire une liste autorisée à partir des résultats publics, jamais du seul formulaire.
  const allowed = new Set(published.filter((path): path is string => path !== null));
  // Dédupliquer les demandes et exclure tout fichier absent des contenus publiés.
  return [...new Set(requested)].filter(path => allowed.has(path));
}