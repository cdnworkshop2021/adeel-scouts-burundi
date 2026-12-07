// Déclarer la page privée dans le routeur déjà utilisé par ADEEL.
import { createFileRoute, useRouter } from '@tanstack/react-router';
// Réinitialiser la limite d'erreur des lectures lors d'une nouvelle tentative.
import { useQueryErrorResetBoundary } from '@tanstack/react-query';
// Réutiliser le cockpit avec ses douze indicateurs et ses actions autorisées.
import { Cockpit } from '@/components/cockpit';
// Préparer les mêmes données que celles lues par le composant du cockpit.
import { cockpitOptions } from '@/lib/cockpit-query';
// Réutiliser le bouton du système visuel pour relancer une lecture échouée.
import { Button } from '@/components/ui/button';

// Conserver l'adresse existante et sa protection par le parent authentifié.
export const Route = createFileRoute('/_authenticated/tableau-de-bord')({
  // Définir une identité propre à cette page privée, sans image de prévisualisation personnelle.
  head: () => ({ meta: [
    // Nommer explicitement le cockpit du Groupe dans l'onglet du navigateur.
    { title: 'Cockpit des responsables — Groupe Scout ADEEL' },
    // Décrire la synthèse administrative sans inclure de données personnelles.
    { name: 'description', content: 'Tableau de bord privé : effectifs, branches, finances et Service Social Interne ADEEL.' },
    // Préparer les métadonnées de titre et de description de cette page.
    { property: 'og:title', content: 'Cockpit des responsables — Groupe Scout ADEEL' },
    { property: 'og:description', content: 'Espace sécurisé de pilotage du Groupe Scout ADEEL.' },
    // Identifier une page web et empêcher son indexation publique.
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' },
  ] }),
  // Attendre les chiffres autorisés avant d'afficher la synthèse.
  loader: async ({ context }) => { await context.queryClient.ensureQueryData({ ...cockpitOptions, revalidateIfStale: true }); },
  // Présenter un état d'attente sans chiffres temporaires inventés.
  pendingComponent: () => <p className="p-8 text-muted-foreground">Chargement du tableau de bord…</p>,
  // Fournir une récupération explicite plutôt qu'un écran blanc.
  errorComponent: CockpitError,
  // Prévoir aussi l'absence éventuelle de page dans le cycle du routeur.
  notFoundComponent: () => <p className="p-8">Tableau de bord introuvable.</p>,
  // Réutiliser le menu latéral installé dans la structure privée du projet.
  component: Cockpit,
});

// Relancer proprement le chargement des indicateurs après une erreur passagère.
function CockpitError() {
  // Accéder au routeur pour répéter la lecture serveur protégée.
  const router = useRouter();
  // Permettre à la lecture de sortir de son état d'erreur.
  const boundary = useQueryErrorResetBoundary();
  // Donner une action de récupération compréhensible sans révéler de détails internes.
  return <div role="alert" className="space-y-4 p-8"><p>Le tableau de bord est momentanément indisponible.</p><Button onClick={() => { boundary.reset(); void router.invalidate(); }}>Réessayer</Button></div>;
}
