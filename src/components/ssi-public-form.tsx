import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { demandePubliqueSchema, validerPieces } from '@/lib/ssi-public';
import { Send, ShieldCheck } from 'lucide-react';

export function SSIPublicForm({ campagnes }: { campagnes: { id: string; titre: string; fermeture: string }[] }) {
  const [campagne, setCampagne] = useState(campagnes[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  if (!campagnes.length) return <section className="mt-10 border-t border-border py-8"><h2 className="font-display text-2xl font-bold text-primary">Demander une aide</h2><p className="mt-3 text-muted-foreground">Les demandes publiques sont actuellement fermées.</p></section>;
  if (sent) return <section className="mt-10 border-t border-border py-8" role="status"><h2 className="flex items-center gap-2 font-display text-2xl font-bold text-primary"><ShieldCheck />Demande enregistrée</h2><p className="mt-3">Votre demande et vos justificatifs ont été transmis au registre privé SSI.</p></section>;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError('');
    const form = e.currentTarget;
    const data = new FormData(form); data.set('campagne_id', campagne);
    const parsed = demandePubliqueSchema.safeParse(Object.fromEntries(['campagne_id','nom','contact','motif','website'].map(k => [k, data.get(k)])));
    const files = data.getAll('pieces').filter((f): f is File => typeof f !== 'string');
    if (!parsed.success || !validerPieces(files)) { setError('Complétez les champs et joignez 1 à 5 justificatifs PDF, JPG ou PNG (10 Mo par document, 12 Mo au total).'); return; }
    setBusy(true);
    try {
      const session = await fetch('/api/ssi-demande', { cache: 'no-store' });
      const { token } = await session.json();
      const response = await fetch('/api/ssi-demande', { method: 'POST', headers: { 'x-ssi-form': token }, body: data });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error(result.error || 'Envoi impossible.');
      form.reset(); setSent(true);
    } catch (e) { setError(e instanceof Error ? e.message : 'Envoi impossible. Réessayez.'); }
    finally { setBusy(false); }
  }
  return <section className="mt-10 border-t border-border py-8"><h2 className="font-display text-2xl font-bold text-primary">Demander une aide</h2><p className="mt-3 text-sm text-muted-foreground">Demande confidentielle · Consultation réservée aux responsables SSI habilités.</p>
    <form onSubmit={submit} className="mt-6 grid max-w-3xl gap-5 sm:grid-cols-2">
      <div className="grid gap-2 sm:col-span-2"><Label>Campagne</Label><Select value={campagne} onValueChange={setCampagne}><SelectTrigger aria-label="Campagne d’aide"><SelectValue /></SelectTrigger><SelectContent>{campagnes.map(c => <SelectItem key={c.id} value={c.id}>{c.titre} · jusqu’au {c.fermeture}</SelectItem>)}</SelectContent></Select></div>
      <div className="grid gap-2"><Label htmlFor="ssi-nom">Nom complet</Label><Input id="ssi-nom" name="nom" autoComplete="name" maxLength={150} required disabled={busy} /></div>
      <div className="grid gap-2"><Label htmlFor="ssi-contact">Téléphone ou adresse e-mail</Label><Input id="ssi-contact" name="contact" maxLength={150} required disabled={busy} /></div>
      <div className="grid gap-2 sm:col-span-2"><Label htmlFor="ssi-motif">Motif et situation à justifier</Label><Textarea id="ssi-motif" name="motif" rows={6} maxLength={4000} required disabled={busy} /></div>
      <div className="grid gap-2 sm:col-span-2"><Label htmlFor="ssi-pieces">Documents justificatifs obligatoires</Label><Input id="ssi-pieces" name="pieces" type="file" multiple accept="application/pdf,image/jpeg,image/png" required disabled={busy} /><p className="text-xs text-muted-foreground">1 à 5 documents · PDF, JPG, PNG · 10 Mo par document, 12 Mo au total</p></div>
      <div className="hidden" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></div>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      <Button type="submit" disabled={busy} className="w-fit"><Send />{busy ? 'Envoi en cours…' : 'Transmettre ma demande'}</Button>
    </form>
  </section>;
}