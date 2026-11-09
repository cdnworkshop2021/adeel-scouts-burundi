import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ContentManager, type ContentTable } from "@/components/content-manager";
import { useIsEditor } from "@/lib/site-content";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/contenus")({
  head: () => ({ meta: [
    { title: "Gestion des contenus — Groupe Scout ADEEL" },
    { name: "description", content: "Gestion privée des textes, actualités et galerie du site ADEEL." },
    { property: "og:title", content: "Gestion des contenus — Groupe Scout ADEEL" },
    { property: "og:description", content: "Espace privé de gestion du site ADEEL." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: Contenus,
});

const ONGLETS: { id: ContentTable; label: string; aide: string }[] = [
  { id: "site_textes", label: "Textes officiels", aide: "Qui sommes-nous, Vision, Mission, Valeurs, Principes… affichés sur la page À propos." },
  { id: "articles", label: "Actualités", aide: "Les actualités visibles apparaissent d'abord sur l'accueil, puis en entier sur la page Actualités." },
  { id: "galerie", label: "Galerie", aide: "Les photos visibles apparaissent sur la page Galerie." },
  { id: "ssi_textes", label: "Social ADEEL", aide: "Présentation publique des actions sociales, sans informations personnelles ni finances internes." },
];

function Contenus() {
  const editor = useIsEditor();
  const [onglet, setOnglet] = useState<ContentTable>("site_textes");
  const actif = ONGLETS.find((o) => o.id === onglet);
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-5 py-10">
        <Link to="/tableau-de-bord" className="text-sm text-secondary underline">← Mon espace</Link>
        <h1 className="mt-3 font-display text-3xl font-bold text-primary">Gestion des contenus du site</h1>
        {!editor ? <p className="mt-6 text-muted-foreground">Réservé à l'administrateur et au Chef de Groupe.</p> : <>
          <div className="mt-6 flex flex-wrap gap-2">
            {ONGLETS.map((o) => <Button key={o.id} variant={o.id === onglet ? "default" : "outline"} onClick={() => setOnglet(o.id)}>{o.label}</Button>)}
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{actif?.aide}</p>
          <div className="mt-6"><ContentManager key={onglet} table={onglet} /></div>
        </>}
      </div>
    </div>
  );
}
