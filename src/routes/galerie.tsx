import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout, PageTitle } from "@/components/site-layout";
import { resolveMedia, useIsEditor } from "@/lib/site-content";

export const Route = createFileRoute("/galerie")({
  head: () => ({
    meta: [
      { title: "Galerie — Groupe Scout ADEEL" },
      { name: "description", content: "Les photos des activités du Groupe Scout ADEEL au Burundi." },
      { property: "og:title", content: "Galerie — Groupe Scout ADEEL" },
      { property: "og:description", content: "Galerie photo du Groupe Scout ADEEL." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Galerie,
});

function Galerie() {
  const editor = useIsEditor();
  const { data: photos = [] } = useQuery({
    queryKey: ["public", "galerie"],
    queryFn: async () => {
      const { data, error } = await supabase.from("galerie").select("*").eq("visible", true).is("deleted_at", null).order("created_at", { ascending: false });
      if (error) throw error;
      const urls = await resolveMedia(data.map((p) => p.image_url));
      return data.map((p) => ({ ...p, image: urls[p.image_url] }));
    },
  });
  return (
    <SiteLayout>
      <PageTitle titre="Galerie" sousTitre="La vie du groupe, en images." />
      <section className="mx-auto max-w-6xl px-5 py-14">
        {editor && <Link to="/contenus" className="mb-6 inline-block text-sm font-semibold text-secondary underline">Gérer la galerie</Link>}
        {photos.length === 0 && <p className="text-muted-foreground">Aucune photo pour le moment.</p>}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {photos.map((p) => (
            <figure key={p.id} className="overflow-hidden rounded-lg bg-card shadow-sm">
              {p.image && <img src={p.image} alt={p.legende || "Photo du groupe"} className="aspect-square w-full object-cover" loading="lazy" />}
              {p.legende && <figcaption className="p-2 text-sm text-muted-foreground">{p.legende}</figcaption>}
            </figure>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
