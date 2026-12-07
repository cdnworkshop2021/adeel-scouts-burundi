import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { UNITS } from '@/lib/units';
import { STATUTS, formatBIF, peutSaisir, peutValider } from '@/lib/tresorerie';
import logo from '@/assets/logo-adeel.jpeg.asset.json';

export const Route = createFileRoute('/_authenticated/tresorerie')({
  head: () => ({ meta: [
    { title: 'Trésorerie — Groupe Scout ADEEL' },
    { name: 'description', content: 'Dépenses en BIF avec double validation du Groupe Scout ADEEL.' },
    { property: 'og:title', content: 'Trésorerie — Groupe Scout ADEEL' },
    { property: 'og:description', content: 'Espace privé de trésorerie ADEEL.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' },
  ] }),
  component: Tresorerie,
});

function useMoi() {
  return useQuery({ queryKey: ['moi-roles'], queryFn: async () => {
    const { data } = await supabase.auth.getUser();
    const id = data.user?.id ?? '';
    const { data: r } = await supabase.from('user_roles').select('role').eq('user_id', id);
    return { id, roles: (r ?? []).map(x => x.role as string) };
  } });
}
function useDepenses() {
  return useQuery({ queryKey: ['depenses'], queryFn: async () => {
    const { data, error } = await supabase.from('depenses').select('*').order('cree_le', { ascending: false });
    if (error) throw error;
    return data;
  } });
}

function Tresorerie() {
  const moi = useMoi();
  const dep = useDepenses();
  const qc = useQueryClient();
  const [filtre, setFiltre] = useState('tous');
  const roles = moi.data?.roles ?? [];
  const liste = (dep.data ?? []).filter(d => filtre === 'tous' || d.statut === filtre);
  const total = (s: string) => (dep.data ?? []).filter(d => d.statut === s).reduce((a, d) => a + Number(d.montant_bif), 0);

  async function decider(id: string, statut: 'validee' | 'rejetee') {
    const commentaire = statut === 'rejetee' ? window.prompt('Motif du rejet ?') ?? '' : '';
    if (statut === 'rejetee' && !commentaire.trim()) return;
    const { error } = await supabase.from('depenses').update({ statut, commentaire_validation: commentaire }).eq('id', id);
    if (error) toast.error(error.message); else { toast.success(statut === 'validee' ? 'Dépense validée.' : 'Dépense rejetée.'); qc.invalidateQueries({ queryKey: ['depenses'] });
      // Actualiser les totaux du cockpit après une opération financière.
      qc.invalidateQueries({ queryKey: ['cockpit'] }); }
  }

  return <main className="min-h-screen bg-background">
    <header className="border-b border-border"><div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="flex items-center gap-3"><img src={logo.url} alt="Groupe Scout ADEEL" className="h-12 w-12 object-contain" /><h1 className="font-display text-2xl font-bold text-primary">Trésorerie</h1></div><Button asChild variant="outline"><Link to="/tableau-de-bord">Mon espace</Link></Button></div></header>
    <div className="mx-auto max-w-5xl space-y-8 px-5 py-8">
      <p className="text-sm text-muted-foreground">Toute dépense doit être validée par le Trésorier ou un membre du CDE. La personne qui saisit une dépense ne peut jamais la valider.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {(['validee', 'en_attente', 'rejetee'] as const).map(s => <div key={s} className="rounded-lg border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{STATUTS[s]}</p><p className="font-display text-2xl font-bold">{formatBIF(total(s))}</p></div>)}
      </div>
      {peutSaisir(roles) && <NouvelleDepense />}
      <section>
        <div className="mb-4 flex flex-wrap items-center gap-2"><h2 className="mr-auto font-display text-xl font-bold">Dépenses</h2>
          {['tous', 'en_attente', 'validee', 'rejetee'].map(f => <Button key={f} size="sm" variant={filtre === f ? 'default' : 'outline'} onClick={() => setFiltre(f)}>{f === 'tous' ? 'Toutes' : STATUTS[f]}</Button>)}</div>
        {dep.isPending ? <p>Chargement…</p> : dep.error ? <p role="alert">Accès indisponible.</p> : <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {liste.map(d => <article key={d.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{d.motif}</h3><Badge variant={d.statut === 'validee' ? 'default' : d.statut === 'rejetee' ? 'destructive' : 'secondary'}>{STATUTS[d.statut]}</Badge></div>
              <p className="text-sm text-muted-foreground">{new Intl.DateTimeFormat('fr', { dateStyle: 'long' }).format(new Date(`${d.depense_le}T12:00:00`))}{d.unit_code && ` · ${UNITS.find(u => u.code === d.unit_code)?.name}`}{d.justificatif && ` · Justificatif : ${d.justificatif}`}</p>
              {d.description && <p className="mt-1 whitespace-pre-line text-sm">{d.description}</p>}
              {d.commentaire_validation && <p className="mt-1 text-sm text-destructive">Motif : {d.commentaire_validation}</p>}</div>
            <div className="text-right"><p className="font-display text-lg font-bold">{formatBIF(Number(d.montant_bif))}</p>
              {d.statut === 'en_attente' && moi.data && peutValider(roles, moi.data.id, d.cree_par) && <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => decider(d.id, 'validee')}>Valider</Button><Button size="sm" variant="outline" onClick={() => decider(d.id, 'rejetee')}>Rejeter</Button></div>}
              {d.statut === 'en_attente' && d.cree_par === moi.data?.id && <p className="mt-2 text-xs text-muted-foreground">Votre demande — en attente d'un autre validateur</p>}</div>
          </article>)}
          {!liste.length && <p className="p-6 text-muted-foreground">Aucune dépense.</p>}
        </div>}
      </section>
    </div>
  </main>;
}

function NouvelleDepense() {
  const qc = useQueryClient();
  const vide = { motif: '', description: '', montant: '', date: new Date().toISOString().slice(0, 10), unit: '', justificatif: '' };
  const [f, setF] = useState(vide);
  const [busy, setBusy] = useState(false);
  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    const montant = Math.round(Number(f.montant));
    if (!f.motif.trim() || !(montant > 0)) { toast.error('Motif et montant positif requis.'); return; }
    setBusy(true);
    const { error } = await supabase.from('depenses').insert({ motif: f.motif.trim(), description: f.description.trim(), montant_bif: montant, depense_le: f.date, unit_code: f.unit || null, justificatif: f.justificatif.trim() });
    setBusy(false);
    if (error) toast.error('Enregistrement impossible.'); else { toast.success('Dépense soumise pour validation.'); setF(vide); qc.invalidateQueries({ queryKey: ['depenses'] });
      // Actualiser les totaux du cockpit après une opération financière.
      qc.invalidateQueries({ queryKey: ['cockpit'] }); }
  }
  return <form onSubmit={envoyer} className="grid gap-4 rounded-lg border border-dashed border-border p-5 sm:grid-cols-2">
    <h2 className="font-display text-xl font-bold sm:col-span-2">Nouvelle dépense</h2>
    <div><Label htmlFor="dep-motif">Motif</Label><Input id="dep-motif" required maxLength={150} value={f.motif} onChange={e => setF({ ...f, motif: e.target.value })} /></div>
    <div><Label htmlFor="dep-montant">Montant (BIF)</Label><Input id="dep-montant" required type="number" min={1} step={1} value={f.montant} onChange={e => setF({ ...f, montant: e.target.value })} /></div>
    <div><Label htmlFor="dep-date">Date</Label><Input id="dep-date" type="date" required value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></div>
    <div><Label htmlFor="dep-unit">Unité (facultatif)</Label><select id="dep-unit" className="h-10 w-full rounded-md border border-input bg-background px-3" value={f.unit} onChange={e => setF({ ...f, unit: e.target.value })}><option value="">Groupe (général)</option>{UNITS.map(u => <option key={u.code} value={u.code}>{u.name}</option>)}</select></div>
    <div className="sm:col-span-2"><Label htmlFor="dep-just">Référence du justificatif (n° de reçu, facture…)</Label><Input id="dep-just" maxLength={200} value={f.justificatif} onChange={e => setF({ ...f, justificatif: e.target.value })} /></div>
    <div className="sm:col-span-2"><Label htmlFor="dep-desc">Détails</Label><Textarea id="dep-desc" maxLength={2000} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
    <Button type="submit" disabled={busy} className="sm:col-span-2 sm:w-fit">{busy ? 'Envoi…' : 'Soumettre pour validation'}</Button>
  </form>;
}
