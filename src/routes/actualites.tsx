import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { SiteLayout, PageTitle } from "@/components/site-layout";
import { useIsEditor } from "@/lib/site-content";
import { dateFr, fetchArticles } from "@/lib/public-content";

export const Route = createFileRoute("/actualites")({
  head: () => ({
    meta: [
      { title: "Actualités — Groupe Scout ADEEL" },
      { name: "description", content: "Toutes les nouvelles et activités du Groupe Scout ADEEL au Burundi." },
      { property: "og:title", content: "Actualités — Groupe Scout ADEEL" },
      { property: "og:description", content: "Les articles complets du Groupe Scout ADEEL." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Actualites,
});

function Actualites() {
  const editor = useIsEditor();
  const { data: articles = [], isSuccess } = useQuery({ queryKey: ["public", "articles"], queryFn: () => fetchArticles() });
  useEffect(() => {
    if (isSuccess && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [isSuccess]);

  return (
    <SiteLayout>
      <PageTitle titre="Actualités" sousTitre="La vie du groupe, en mots." />
      <section className="mx-auto max-w-4xl px-5 py-14">
        {editor && <Link to="/contenus" className="mb-6 inline-block text-sm font-semibold text-secondary underline">Gérer les actualités</Link>}
        {articles.length === 0 && <p className="text-muted-foreground">Aucun article pour le moment.</p>}
        <div className="space-y-10">
          {articles.map((a) => (
            <article key={a.id} id={a.id} className="scroll-mt-24 overflow-hidden rounded-xl bg-card shadow-sm">
              {a.image && <img src={a.image} alt={a.titre} className="aspect-video w-full object-cover" />}
              <div className="p-6 md:p-8">
                <p className="text-sm font-semibold text-accent">{dateFr(a.publie_le)}</p>
                <h2 className="mt-1 font-display text-2xl font-bold">{a.titre}</h2>
                <p className="mt-4 whitespace-pre-line leading-relaxed">{a.contenu}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
