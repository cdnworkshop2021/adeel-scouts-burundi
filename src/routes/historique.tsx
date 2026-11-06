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

export const Route = createFileRoute("/historique")({
  head: () => ({
    meta: [
      { title: "Historique — Groupe Scout ADEEL" },
      { name: "description", content: "Les grandes dates du Groupe Scout ADEEL au Burundi, avec photos d'archives." },
      { property: "og:title", content: "Historique du Groupe Scout ADEEL" },
      { property: "og:description", content: "Frise chronologique et archives du Groupe Scout ADEEL." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Historique,
});

function Historique() {
  const editor = useIsEditor();
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["historique"],
    queryFn: async () => {
      const { data, error } = await supabase.from("historique").select("*").eq("visible", true).is("deleted_at", null).order("annee").order("created_at");
      if (error) throw error;
      const urls = await resolveMedia(data.map((h) => h.photo_url));
      return data.map((h) => ({ ...h, photo: h.photo_url ? urls[h.photo_url] : undefined }));
    },
  });

  async function supprimer(id: string) {
    const { error } = await supabase.from("historique").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error("Suppression impossible."); else qc.invalidateQueries({ queryKey: ["historique"] });
  }

  return (
    <SiteLayout>
      <PageTitle titre="Historique du Groupe" sousTitre="Notre parcours, année après année." />
      <section className="mx-auto max-w-4xl px-5 py-14">
        {data.length === 0 && <p className="text-muted-foreground">L'historique sera publié prochainement.</p>}
        <ol className="relative border-l-4 border-accent/60 pl-8">
          {data.map((h) => (
            <li key={h.id} className="relative mb-12">
              <span className="absolute -left-[46px] top-1 h-5 w-5 rounded-full border-4 border-card bg-secondary" />
              <p className="font-display text-2xl font-extrabold text-secondary">{h.annee}</p>
              <h2 className="font-display text-xl font-bold text-primary">{h.titre}</h2>
              {h.texte && <p className="mt-2 whitespace-pre-line text-muted-foreground">{h.texte}</p>}
              {h.photo && <img src={h.photo} alt={h.titre} className="mt-4 max-h-96 rounded-lg object-cover shadow-sm" />}
              {editor && <Button variant="outline" size="sm" className="mt-3" onClick={() => supprimer(h.id)}>Retirer</Button>}
            </li>
          ))}
        </ol>
        {editor && <AjoutEtape />}
      </section>
    </SiteLayout>
  );
}

function AjoutEtape() {
  const qc = useQueryClient();
  const [annee, setAnnee] = useState("");
  const [titre, setTitre] = useState("");
  const [texte, setTexte] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const photo_url = file ? await uploadMedia(file, "historique") : null;
      const { error } = await supabase.from("historique").insert({ annee, titre, texte, photo_url });
      if (error) throw error;
      setAnnee(""); setTitre(""); setTexte(""); setFile(null);
      (e.target as HTMLFormElement).reset();
      toast.success("Étape publiée.");
      qc.invalidateQueries({ queryKey: ["historique"] });
    } catch { toast.error("Enregistrement impossible."); }
    setBusy(false);
  }

  return (
    <form onSubmit={envoyer} className="grid gap-3 rounded-xl border border-dashed border-primary/40 bg-card p-5 md:grid-cols-2">
      <p className="font-semibold text-primary md:col-span-2">Ajouter une étape (administrateurs)</p>
      <Input placeholder="Année (ex. 2015)" value={annee} onChange={(e) => setAnnee(e.target.value)} required />
      <Input placeholder="Titre" value={titre} onChange={(e) => setTitre(e.target.value)} required />
      <Textarea className="md:col-span-2" placeholder="Texte" value={texte} onChange={(e) => setTexte(e.target.value)} />
      <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <Button type="submit" disabled={busy}>{busy ? "Envoi…" : "Publier"}</Button>
    </form>
  );
}
