import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { resolveMedia, uploadMedia } from "@/lib/site-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { joursRestants } from "@/lib/corbeille";

export type ContentTable = "site_textes" | "articles" | "galerie" | "ssi_textes";
type Field = { key: string; label: string; kind: "text" | "textarea" | "number" | "image"; required?: boolean };
type Row = Record<string, unknown> & { id: string; visible: boolean; deleted_at: string | null };

export const CONFIGS: Record<ContentTable, { label: string; fields: Field[]; order: string; titleKey: string }> = {
  ssi_textes: {
    label: "texte social", order: "ordre", titleKey: "titre",
    fields: [
      { key: "titre", label: "Titre", kind: "text", required: true },
      { key: "contenu", label: "Texte", kind: "textarea", required: true },
      { key: "ordre", label: "Ordre d'affichage", kind: "number" },
    ],
  },
  site_textes: {
    label: "texte", order: "ordre", titleKey: "titre",
    fields: [
      { key: "titre", label: "Rubrique (ex. Vision, Mission…)", kind: "text", required: true },
      { key: "contenu", label: "Texte", kind: "textarea", required: true },
      { key: "ordre", label: "Ordre d'affichage", kind: "number" },
    ],
  },
  articles: {
    label: "article", order: "publie_le", titleKey: "titre",
    fields: [
      { key: "titre", label: "Titre", kind: "text", required: true },
      { key: "resume", label: "Résumé affiché sur l'accueil", kind: "textarea", required: true },
      { key: "contenu", label: "Texte intégral", kind: "textarea", required: true },
      { key: "image_url", label: "Photo de couverture", kind: "image" },
    ],
  },
  galerie: {
    label: "photo", order: "created_at", titleKey: "legende",
    fields: [
      { key: "legende", label: "Légende", kind: "text" },
      { key: "image_url", label: "Photo", kind: "image", required: true },
    ],
  },
};

// Les tables partagent les colonnes visible/deleted_at ; on passe par un client non typé pour le code générique.
const db = (t: ContentTable) => supabase.from(t as "articles") as unknown as ReturnType<typeof supabase.from>;

export function ContentManager({ table }: { table: ContentTable }) {
  const cfg = CONFIGS[table];
  const qc = useQueryClient();
  const [vue, setVue] = useState<"actifs" | "corbeille">("actifs");
  const [edit, setEdit] = useState<Row | null>(null);
  const key = ["gestion", table];
  const { data = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      await supabase.rpc("purge_corbeille");
      const { data, error } = await db(table).select("*").order(cfg.order, { ascending: table === "site_textes" || table === "ssi_textes" });
      if (error) throw error;
      const rows = (data ?? []) as Row[];
      const urls = await resolveMedia(rows.map((r) => r["image_url"] as string | null));
      return rows.map((r): Row => ({ ...r, _img: r["image_url"] ? urls[r["image_url"] as string] : undefined }));
    },
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: ["public", table] }); };

  async function maj(id: string, patch: Record<string, unknown>, msg: string) {
    const { error } = await db(table).update(patch).eq("id", id);
    if (error) toast.error("Action impossible."); else { toast.success(msg); refresh(); }
  }
  async function supprimerDefinitivement(id: string) {
    if (!confirm("Supprimer définitivement ? Cette action est irréversible.")) return;
    const { error } = await db(table).delete().eq("id", id);
    if (error) toast.error("Suppression impossible."); else { toast.success("Supprimé définitivement."); refresh(); }
  }

  const actifs = data.filter((r) => !r.deleted_at);
  const corbeille = data.filter((r) => r.deleted_at);
  const liste = vue === "actifs" ? actifs : corbeille;

  return (
    <div className="space-y-6">
      <Formulaire table={table} row={edit} onDone={() => { setEdit(null); refresh(); }} onCancel={() => setEdit(null)} />
      <div className="flex gap-2">
        <Button variant={vue === "actifs" ? "default" : "outline"} size="sm" onClick={() => setVue("actifs")}>Contenus ({actifs.length})</Button>
        <Button variant={vue === "corbeille" ? "default" : "outline"} size="sm" onClick={() => setVue("corbeille")}><Trash2 className="h-4 w-4" /> Corbeille ({corbeille.length})</Button>
      </div>
      {vue === "corbeille" && <p className="text-sm text-muted-foreground">Les éléments de la corbeille sont supprimés définitivement après 30 jours.</p>}
      {liste.length === 0 && <p className="text-muted-foreground">Aucun élément.</p>}
      <ul className="space-y-3">
        {liste.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4">
            {typeof r["_img"] === "string" && <img src={r["_img"]} alt="" className="h-16 w-16 rounded object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{String(r[cfg.titleKey] || "(sans légende)")}</p>
              <div className="mt-1 flex gap-2">
                {r.deleted_at ? <Badge variant="destructive">Corbeille · {joursRestants(r.deleted_at)} j restants</Badge>
                  : r.visible ? <Badge>Visible</Badge> : <Badge variant="secondary">Masqué</Badge>}
              </div>
            </div>
            {r.deleted_at ? (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => maj(r.id, { deleted_at: null }, "Restauré.")}><RotateCcw className="h-4 w-4" /> Restaurer</Button>
                <Button size="sm" variant="destructive" onClick={() => supprimerDefinitivement(r.id)}>Supprimer définitivement</Button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => { setEdit(r); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil className="h-4 w-4" /> Modifier</Button>
                <Button size="sm" variant="outline" onClick={() => maj(r.id, { visible: !r.visible }, r.visible ? "Masqué au public." : "Visible au public.")}>
                  {r.visible ? <><EyeOff className="h-4 w-4" /> Masquer</> : <><Eye className="h-4 w-4" /> Afficher</>}
                </Button>
                <Button size="sm" variant="outline" onClick={() => maj(r.id, { deleted_at: new Date().toISOString() }, "Placé dans la corbeille.")}><Trash2 className="h-4 w-4" /> Corbeille</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Formulaire({ table, row, onDone, onCancel }: { table: ContentTable; row: Row | null; onDone: () => void; onCancel: () => void }) {
  const cfg = CONFIGS[table];
  const init = () => Object.fromEntries(cfg.fields.filter((f) => f.kind !== "image").map((f) => [f.key, row ? String(row[f.key] ?? "") : f.kind === "number" ? "0" : ""]));
  const [vals, setVals] = useState<Record<string, string>>(init);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [lastId, setLastId] = useState<string | null>(null);
  if ((row?.id ?? null) !== lastId) { setLastId(row?.id ?? null); setVals(init()); setFiles([]); }
  const imgField = cfg.fields.find((f) => f.kind === "image");
  const multiple = table === "galerie" && !row;

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    if (imgField?.required && !row && !files.length) { toast.error("Choisissez une photo."); return; }
    setBusy(true);
    try {
      const base: Record<string, unknown> = { ...vals };
      if ("ordre" in base) base["ordre"] = Number(base["ordre"]) || 0;
      if (row) {
        if (imgField && files[0]) base[imgField.key] = await uploadMedia(files[0], table);
        const { error } = await db(table).update(base).eq("id", row.id);
        if (error) throw error;
        toast.success("Modifications enregistrées.");
      } else {
        const lots = imgField && files.length ? files : [null];
        for (const f of lots) {
          const rec = { ...base };
          if (imgField && f) rec[imgField.key] = await uploadMedia(f, table);
          const { error } = await db(table).insert(rec);
          if (error) throw error;
        }
        toast.success("Publié.");
      }
      setVals(Object.fromEntries(Object.keys(vals).map((k) => [k, k === "ordre" ? "0" : ""])));
      setFiles([]);
      (e.target as HTMLFormElement).reset();
      onDone();
    } catch { toast.error("Enregistrement impossible."); }
    setBusy(false);
  }

  return (
    <form onSubmit={envoyer} className="grid gap-3 rounded-xl border border-dashed border-primary/40 bg-card p-5">
      <p className="font-semibold text-primary">{row ? `Modifier ce ${cfg.label}` : `Ajouter un ${cfg.label}`}</p>
      {cfg.fields.map((f) => (
        <label key={f.key} className="grid gap-1 text-sm font-medium">
          {f.label}
          {f.kind === "textarea" ? <Textarea rows={f.key === "contenu" ? 6 : 3} value={vals[f.key]} required={f.required} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />
            : f.kind === "image" ? <Input type="file" accept="image/*" multiple={multiple} onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
            : <Input type={f.kind === "number" ? "number" : "text"} value={vals[f.key]} required={f.required} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />}
        </label>
      ))}
      {row && imgField && <p className="text-xs text-muted-foreground">Laissez la photo vide pour garder l'actuelle.</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>{busy ? "Envoi…" : row ? "Enregistrer" : "Publier"}</Button>
        {row && <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>}
      </div>
    </form>
  );
}
