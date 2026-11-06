import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout, PageTitle } from "@/components/site-layout";
import { resolveMedia, uploadMedia, useIsEditor } from "@/lib/site-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos — Groupe Scout ADEEL" },
      { name: "description", content: "Qui sommes-nous, vision, mission, valeurs et principes du Groupe Scout ADEEL, son fondateur, la Maîtrise et le Comité." },
      { property: "og:title", content: "À propos du Groupe Scout ADEEL" },
      { property: "og:description", content: "Vision, mission, valeurs, fondateur et équipe dirigeante du Groupe Scout ADEEL au Burundi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: APropos,
});

type Categorie = "fondateur" | "maitrise" | "comite";

function useTextes() {
  return useQuery({
    queryKey: ["public", "site_textes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_textes").select("*").eq("visible", true).is("deleted_at", null).order("ordre").order("created_at");
      if (error) throw error;
      return data;
    },
  });
}

function usePersonnes() {
  return useQuery({
    queryKey: ["site_personnes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_personnes").select("*").eq("visible", true).is("deleted_at", null).order("ordre").order("created_at");
      if (error) throw error;
      const urls = await resolveMedia(data.map((p) => p.photo_url));
      return data.map((p) => ({ ...p, photo: p.photo_url ? urls[p.photo_url] : undefined }));
    },
  });
}

function APropos() {
  const editor = useIsEditor();
  const { data = [] } = usePersonnes();
  const { data: textes = [] } = useTextes();
  const qc = useQueryClient();

  async function supprimer(id: string) {
    const { error } = await supabase.from("site_personnes").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error("Suppression impossible."); else qc.invalidateQueries({ queryKey: ["site_personnes"] });
  }

  const groupe = (c: Categorie) => data.filter((p) => p.categorie === c);

  return (
    <SiteLayout>
      <PageTitle titre="À propos de nous" sousTitre="Justice - Unité - Service" />
      <section className="mx-auto grid max-w-6xl gap-5 px-5 py-14 md:grid-cols-2 lg:grid-cols-3">
        {editor && <Link to="/contenus" className="text-sm font-semibold text-secondary underline md:col-span-2 lg:col-span-3">Gérer les textes officiels</Link>}
        {textes.length === 0 && <p className="text-muted-foreground md:col-span-2 lg:col-span-3">Présentation bientôt disponible.</p>}
        {textes.map((b) => (
          <div key={b.id} className="rounded-xl border-t-4 border-secondary bg-card p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-secondary">{b.titre}</h2>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">{b.contenu}</p>
          </div>
        ))}
      </section>

      {([
        ["fondateur", "Le Fondateur"],
        ["maitrise", "La Maîtrise"],
        ["comite", "Le Comité du Groupe"],
      ] as [Categorie, string][]).map(([cat, titre], i) => (
        <section key={cat} className={i % 2 === 0 ? "bg-muted py-14" : "py-14"}>
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="font-display text-3xl font-bold text-primary">{titre}</h2>
            {groupe(cat).length === 0 && <p className="mt-4 text-muted-foreground">Présentation bientôt disponible.</p>}
            <div className={cat === "fondateur" ? "mt-8 space-y-6" : "mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"}>
              {groupe(cat).map((p) => (
                <div key={p.id} className={`rounded-xl bg-card p-6 shadow-sm ${cat === "fondateur" ? "flex flex-col gap-6 md:flex-row" : ""}`}>
                  {p.photo && <img src={p.photo} alt={p.nom} className={cat === "fondateur" ? "h-64 w-full rounded-lg object-cover md:w-56" : "aspect-square w-full rounded-lg object-cover"} />}
                  <div className={cat === "fondateur" ? "" : "mt-4"}>
                    <h3 className="font-display text-xl font-bold">{p.nom}</h3>
                    {p.fonction && <p className="text-sm font-semibold text-accent">{p.fonction}</p>}
                    {p.biographie && <p className="mt-2 whitespace-pre-line text-muted-foreground">{p.biographie}</p>}
                    {editor && <Button variant="outline" size="sm" className="mt-3" onClick={() => supprimer(p.id)}>Retirer</Button>}
                  </div>
                </div>
              ))}
            </div>
            {editor && <AjoutPersonne categorie={cat} />}
          </div>
        </section>
      ))}
    </SiteLayout>
  );
}

function AjoutPersonne({ categorie }: { categorie: Categorie }) {
  const qc = useQueryClient();
  const [nom, setNom] = useState("");
  const [fonction, setFonction] = useState("");
  const [bio, setBio] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const photo_url = file ? await uploadMedia(file, categorie) : null;
      const { error } = await supabase.from("site_personnes").insert({ categorie, nom, fonction, biographie: bio, photo_url });
      if (error) throw error;
      setNom(""); setFonction(""); setBio(""); setFile(null);
      (e.target as HTMLFormElement).reset();
      toast.success("Ajouté.");
      qc.invalidateQueries({ queryKey: ["site_personnes"] });
    } catch { toast.error("Enregistrement impossible."); }
    setBusy(false);
  }

  return (
    <form onSubmit={envoyer} className="mt-8 grid gap-3 rounded-xl border border-dashed border-primary/40 bg-card p-5 md:grid-cols-2">
      <p className="font-semibold text-primary md:col-span-2">Ajouter une personne (visible par les administrateurs seulement)</p>
      <Input placeholder="Nom complet" value={nom} onChange={(e) => setNom(e.target.value)} required />
      <Input placeholder="Fonction" value={fonction} onChange={(e) => setFonction(e.target.value)} />
      <Textarea className="md:col-span-2" placeholder="Biographie" value={bio} onChange={(e) => setBio(e.target.value)} />
      <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <Button type="submit" disabled={busy}>{busy ? "Envoi…" : "Ajouter"}</Button>
    </form>
  );
}
