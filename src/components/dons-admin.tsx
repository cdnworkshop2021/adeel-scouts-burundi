import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useDonsConfig, type DonsConfig } from "@/lib/dons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

export function DonsAdmin() {
  const { data } = useDonsConfig();
  const client = useQueryClient();
  const [f, setF] = useState<DonsConfig>({ actif: false, titre: "", message: "", coordonnees: "", whatsapp: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data); }, [data]);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.from("site_dons").update({ ...f, updated_at: new Date().toISOString() }).eq("id", 1);
    setBusy(false);
    if (error) { toast.error("Enregistrement impossible (réservé à l'administrateur principal)."); return; }
    toast.success("Paramètres des dons enregistrés."); await client.invalidateQueries({ queryKey: ["site-dons"] });
  }
  return (
    <section className="border-b border-border py-8">
      <h2 className="mb-5 font-display text-xl font-bold">Bouton « Faire un don »</h2>
      <form onSubmit={save} className="grid gap-4">
        <div className="flex items-center gap-3"><Switch id="don-actif" checked={f.actif} onCheckedChange={v => setF({ ...f, actif: v })} /><Label htmlFor="don-actif">{f.actif ? "Activé — visible sur le site" : "Désactivé — caché"}</Label></div>
        <div className="space-y-2"><Label htmlFor="don-titre">Titre de la page</Label><Input id="don-titre" maxLength={120} value={f.titre} onChange={e => setF({ ...f, titre: e.target.value })} placeholder="Faire un don" /></div>
        <div className="space-y-2"><Label htmlFor="don-msg">Message aux donateurs</Label><Textarea id="don-msg" maxLength={3000} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor="don-coord">Coordonnées (Lumicash, EcoCash, banque…)</Label><Textarea id="don-coord" maxLength={2000} value={f.coordonnees} onChange={e => setF({ ...f, coordonnees: e.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor="don-wa">Numéro WhatsApp</Label><Input id="don-wa" maxLength={30} value={f.whatsapp} onChange={e => setF({ ...f, whatsapp: e.target.value })} placeholder="+257 71 920 034" /></div>
        <div><Button type="submit" disabled={busy}>Enregistrer</Button></div>
      </form>
    </section>
  );
}
