import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles } from "lucide-react";
import { resumerDemandeSSI } from "@/lib/ssi.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function SSIResumeIA() {
  const resumer = useServerFn(resumerDemandeSSI);
  const [texte, setTexte] = useState("");
  const [resume, setResume] = useState("");
  const [erreur, setErreur] = useState("");
  const [busy, setBusy] = useState(false);
  async function lancer() {
    setBusy(true); setErreur(""); setResume("");
    try { const r = await resumer({ data: { texte } }); if ("error" in r && r.error) setErreur(r.error); else setResume(r.resume); }
    catch (e) { setErreur(e instanceof Error ? e.message : "Résumé indisponible."); }
    finally { setBusy(false); }
  }
  return (
    <div className="grid gap-2 rounded-md border border-dashed border-border p-3">
      <p className="text-sm font-semibold">Résumé par l'assistant</p>
      <p className="text-xs text-muted-foreground">Collez les réponses sans nom, matricule, téléphone ni adresse. Les coordonnées restantes sont masquées automatiquement.</p>
      <Textarea aria-label="Réponses anonymisées" maxLength={6000} value={texte} onChange={e => setTexte(e.target.value)} placeholder="Ex. : Mère seule, 3 enfants, frais scolaires impayés depuis 2 mois…" />
      <div><Button type="button" size="sm" variant="outline" disabled={busy || texte.trim().length < 20} onClick={() => void lancer()}><Sparkles />{busy ? "Analyse…" : "Résumer les besoins"}</Button></div>
      {erreur && <p role="alert" className="text-sm text-destructive">{erreur}</p>}
      {resume && <div className="whitespace-pre-line rounded-md bg-muted p-3 text-sm">{resume}</div>}
    </div>
  );
}
