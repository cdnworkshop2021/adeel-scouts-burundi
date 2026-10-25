import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout, PageTitle } from "@/components/site-layout";
import { resolveMedia, uploadMedia, useIsEditor } from "@/lib/site-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/actualites")({
  head: () => ({
    meta: [
      { title: "Actualités & Galerie — Groupe Scout ADEEL" },
      { name: "description", content: "Les dernières nouvelles et photos des activités du Groupe Scout ADEEL." },
      { property: "og:title", content: "Actualités & Galerie — Groupe Scout ADEEL" },
      { property: "og:description", content: "Articles et galerie photo du Groupe Scout ADEEL au Burundi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Actualites,
});

const dateFr = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Bujumbura" });

function Actualites() {
  const editor = useIsEditor();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["actualites"],
    queryFn: async () => {
      const [a, g] = await Promise.all([
        supabase.from("articles").select("*").order("publie_le", { ascending: false }),
        supabase.from("galerie").select("*").order("created_at", { ascending: false }),
      ]);
      if (a.error) throw a.error;
      if (g.error) throw g.error;
      const urls = await resolveMedia([...a.data.map((x) => x.image_url), ...g.data.map((x) => x.image_url)]);
      return {
        articles: a.data.map((x) => ({ ...x, image: x.image_url ? urls[x.image_url] : undefined })),
        photos: g.data.map((x) => ({ ...x, image: urls[x.image_url] })),
      };
    },
  });

  async function supprimer(table: "articles" | "galerie", id: string) {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) toast.error("Suppression impossible."); else qc.invalidateQueries({ queryKey: ["actualites"] });
  }

  const articles = data?.articles ?? [];
  const photos = data?.photos ?? [];

  return (
    <SiteLayout>
      <PageTitle titre="Actualités & Galerie" sousTitre="La vie du groupe, en mots et en images." />
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="font-display text-3xl font-bold text-primary">Actualités</h2>
        {articles.length === 0 && <p className="mt-4 text-muted-foreground">Aucun article pour le moment.</p>}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {articles.map((a) => (
            <article key={a.id} className="overflow-hidden rounded-xl bg-card shadow-sm">
              {a.image && <img src={a.image} alt={a.titre} className="aspect-video w-full object-cover" />}
              <div className="p-6">
                <p className="text-sm font-semibold text-accent">{dateFr(a.publie_le)}</p>
                <h3 className="mt-1 font-display text-xl font-bold">{a.titre}</h3>
                <p className="mt-2 whitespace-pre-line text-muted-foreground">{a.contenu}</p>
                {editor && <Button variant="outline" size="sm" className="mt-3" onClick={() => supprimer("articles", a.id)}>Retirer</Button>}
              </div>
            </article>
          ))}
        </div>
        {editor && <AjoutArticle />}
      </section>

      <section className="bg-muted py-14">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-display text-3xl font-bold text-primary">Galerie</h2>
          {photos.length === 0 && <p className="mt-4 text-muted-foreground">Aucune photo pour le moment.</p>}
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {photos.map((p) => (
              <figure key={p.id} className="overflow-hidden rounded-lg bg-card shadow-sm">
                {p.image && <img src={p.image} alt={p.legende || "Photo du groupe"} className="aspect-square w-full object-cover" />}
                {(p.legende || editor) && (
                  <figcaption className="flex items-center justify-between gap-2 p-2 text-sm text-muted-foreground">
                    <span>{p.legende}</span>
                    {editor && <Button variant="ghost" size="sm" onClick={() => supprimer("galerie", p.id)}>Retirer</Button>}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
          {editor && <AjoutPhoto />}
        </div>
      </section>
    </SiteLayout>
  );
}

function AjoutArticle() {
  const qc = useQueryClient();
  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const image_url = file ? await uploadMedia(file, "articles") : null;
      const { error } = await supabase.from("articles").insert({ titre, contenu, image_url });
      if (error) throw error;
      setTitre(""); setContenu(""); setFile(null);
      (e.target as HTMLFormElement).reset();
      toast.success("Article publié.");
      qc.invalidateQueries({ queryKey: ["actualites"] });
    } catch { toast.error("Publication impossible."); }
    setBusy(false);
  }
  return (
    <form onSubmit={envoyer} className="mt-8 grid gap-3 rounded-xl border border-dashed border-primary/40 bg-card p-5">
      <p className="font-semibold text-primary">Publier un article (administrateurs)</p>
      <Input placeholder="Titre" value={titre} onChange={(e) => setTitre(e.target.value)} required />
      <Textarea placeholder="Texte de l'article" rows={5} value={contenu} onChange={(e) => setContenu(e.target.value)} required />
      <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <Button type="submit" disabled={busy}>{busy ? "Envoi…" : "Publier"}</Button>
    </form>
  );
}

function AjoutPhoto() {
  const qc = useQueryClient();
  const [legende, setLegende] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    if (!files.length) return;
    setBusy(true);
    try {
      for (const f of files) {
        const image_url = await uploadMedia(f, "galerie");
        const { error } = await supabase.from("galerie").insert({ legende, image_url });
        if (error) throw error;
      }
      setLegende(""); setFiles([]);
      (e.target as HTMLFormElement).reset();
      toast.success("Photos ajoutées.");
      qc.invalidateQueries({ queryKey: ["actualites"] });
    } catch { toast.error("Envoi impossible."); }
    setBusy(false);
  }
  return (
    <form onSubmit={envoyer} className="mt-8 grid gap-3 rounded-xl border border-dashed border-primary/40 bg-card p-5 md:grid-cols-3">
      <p className="font-semibold text-primary md:col-span-3">Ajouter des photos (administrateurs)</p>
      <Input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} required />
      <Input placeholder="Légende (facultatif)" value={legende} onChange={(e) => setLegende(e.target.value)} />
      <Button type="submit" disabled={busy}>{busy ? "Envoi…" : "Ajouter"}</Button>
    </form>
  );
}
