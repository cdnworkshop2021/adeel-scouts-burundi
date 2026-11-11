/** Masque les coordonnées évidentes avant tout envoi à l'assistant IA (filet de sécurité, l'agent anonymise d'abord). */
export function masquerDonnees(texte: string): string {
  return texte
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[e-mail masqué]")
    .replace(/\+?\d[\d\s().-]{6,}\d/g, "[numéro masqué]");
}
