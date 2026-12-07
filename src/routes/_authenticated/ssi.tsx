import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useSuspenseQuery, useQueryClient, queryOptions } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { HeartHandshake, Plus, FileText, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { SSIResumeIA } from '@/components/ssi-resume-ia';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { getSSI, getSSIAccess, saveSSICampaign, saveSSIDossier, decideSSI, reconduireSSI } from '@/lib/ssi.functions';
import { SSI_STATUTS, ssiHead } from '@/lib/ssi';

const options = queryOptions({ queryKey: ['ssi-registre'], queryFn: () => getSSI(), retry: false });
export const Route = createFileRoute('/_authenticated/ssi')({
  beforeLoad: async () => { if (!await getSSIAccess()) throw redirect({ to: '/tableau-de-bord' }); },
  loader: ({ context }) => context.queryClient.ensureQueryData(options),
  head: () => ssiHead('SSI - ADEEL', 'Registre confidentiel du Service Social Interne ADEEL.', true),
  component: SSI,
});

function SSI() {
  const { data } = useSuspenseQuery(options);
  const client = useQueryClient();
  const saveCampaign = useServerFn(saveSSICampaign);
  const saveDossier = useServerFn(saveSSIDossier);
  const decision = useServerFn(decideSSI);
  const reconduire = useServerFn(reconduireSSI);
  const [vue, setVue] = useState<'dossiers' | 'campagnes'>('dossiers');
  const [nouveau, setNouveau] = useState(false);
  const [busy, setBusy] = useState(false);
  const [filtre, setFiltre] = useState('tous');
  const [statut, setStatut] = useState('tous');
  const [search, setSearch] = useState('');
  const [campagne, setCampagne] = useState({ titre: '', evenement: 'autre' as 'autre' | 'ramadan' | 'eid', ouverture: '', fermeture: '', externe: false, source_ramadan: '' });
  const [dossier, setDossier] = useState({ campagne_id: '', nom: '', matricule: '', contact: '', motif: '' });
  const [files, setFiles] = useState<File[]>([]);
  const [edit, setEdit] = useState<string | null>(null);
  const [avis, setAvis] = useState('');
  const [etat, setEtat] = useState<keyof typeof SSI_STATUTS>('en_attente');
  // Actualiser aussi les totaux sociaux du cockpit après dépôt, décision ou reconduction.
  const refresh = () => Promise.all([
    // Recharger le registre confidentiel sous les droits de l'utilisateur connecté.
    client.invalidateQueries({ queryKey: ['ssi-registre'] }),
    // Invalider uniquement la synthèse administrative, sans lire de dossiers supplémentaires.
    client.invalidateQueries({ queryKey: ['cockpit'] }),
  ]);
  async function action(work: () => Promise<unknown>, message: string) {
    setBusy(true);
    try { await work(); toast.success(message); await refresh(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Action impossible.'); }
    finally { setBusy(false); }
  }
  async function ajouterDossier(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!files.length) { toast.error('Joignez les documents justificatifs.'); return; }
    const form = e.currentTarget;
    await action(async () => {
      const user = await supabase.auth.getUser();
      if (!user.data.user) throw new Error('Reconnectez-vous.');
      const pieces: string[] = [];
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024 || !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) throw new Error('PDF, JPG ou PNG de 10 Mo maximum.');
        const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg';
        const path = `${user.data.user.id}/${crypto.randomUUID()}.${ext}`;
        const r = await supabase.storage.from('ssi-justificatifs').upload(path, file, { contentType: file.type });
        if (r.error) throw new Error('Envoi du justificatif impossible.');
        pieces.push(path);
      }
      await saveDossier({ data: { ...dossier, pieces } });
      setDossier({ campagne_id: '', nom: '', matricule: '', contact: '', motif: '' }); setFiles([]); setNouveau(false); form.reset();
    }, 'Dossier enregistré.');
  }
  async function ouvrirPiece(path: string) {
    // Open synchronously to preserve the browser's user gesture.
    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    const r = await supabase.storage.from('ssi-justificatifs').createSignedUrl(path, 120);
    if (r.error || !r.data) { tab?.close(); toast.error('Justificatif indisponible.'); return; }
    if (tab) tab.location.href = r.data.signedUrl;
  }
  const liste = data.dossiers.filter(d => (filtre === 'tous' || d.campagne_id === filtre) && (statut === 'tous' || d.statut === statut) && `${d.nom} ${d.matricule ?? ''}`.toLowerCase().includes(search.toLowerCase()));
  const annee = Number(campagne.ouverture.slice(0, 4)) || new Date().getFullYear();
  const nombre = data.campagnes.filter(c => c.externe && c.ouverture.startsWith(String(annee))).length;

  return <main className="min-h-screen bg-background">
    <header className="border-b border-border bg-card"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5"><div><h1 className="flex items-center gap-3 font-display text-3xl font-bold text-primary"><HeartHandshake />SSI - ADEEL</h1><p className="mt-1 text-sm text-muted-foreground">Service Social Interne · Espace confidentiel</p></div><Button asChild variant="outline"><Link to="/tableau-de-bord">Mon espace</Link></Button></div></header>
    <div className="mx-auto max-w-6xl px-5 py-8">
      <div className="grid gap-4 border-b border-border pb-6 sm:grid-cols-3">{[['Dossiers', data.dossiers.length], ['En attente', data.dossiers.filter(d => d.statut === 'en_attente').length], ['Retenus', data.dossiers.filter(d => ['accorde', 'en_cours', 'cloture'].includes(d.statut)).length]].map(([label, n]) => <div key={label}><p className="text-sm text-muted-foreground">{label}</p><p className="font-display text-3xl font-bold">{n}</p></div>)}</div>
      <div className="my-6 flex flex-wrap gap-2"><Button variant={vue === 'dossiers' ? 'default' : 'outline'} onClick={() => { setVue('dossiers'); setNouveau(false); }}>Dossiers</Button><Button variant={vue === 'campagnes' ? 'default' : 'outline'} onClick={() => { setVue('campagnes'); setNouveau(false); }}>Campagnes</Button><Button className="sm:ml-auto" variant="outline" onClick={() => setNouveau(!nouveau)}><Plus />{vue === 'dossiers' ? 'Enregistrer un dossier' : 'Nouvelle campagne'}</Button></div>
      {nouveau && vue === 'campagnes' && <form className="mb-8 grid gap-4 border-y border-border py-6 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void action(async () => { await saveCampaign({ data: { ...campagne, source_ramadan: campagne.source_ramadan || null } }); setNouveau(false); }, 'Campagne enregistrée.'); }}>
        <label className="grid gap-1 text-sm">Titre<Input required value={campagne.titre} maxLength={150} onChange={e => setCampagne({ ...campagne, titre: e.target.value })} /></label>
        <label className="grid gap-1 text-sm">Événement<Select value={campagne.evenement} onValueChange={v => { if (v === 'ramadan' || v === 'eid' || v === 'autre') setCampagne({ ...campagne, evenement: v, source_ramadan: '' }); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="autre">Autre</SelectItem><SelectItem value="ramadan">Ramadan</SelectItem><SelectItem value="eid">Aïd al-Fitr</SelectItem></SelectContent></Select></label>
        <label className="grid gap-1 text-sm">Ouverture<Input type="date" required value={campagne.ouverture} onChange={e => setCampagne({ ...campagne, ouverture: e.target.value })} /></label><label className="grid gap-1 text-sm">Clôture<Input type="date" required min={campagne.ouverture} value={campagne.fermeture} onChange={e => setCampagne({ ...campagne, fermeture: e.target.value })} /></label>
        {campagne.evenement === 'eid' && <label className="grid gap-1 text-sm">Campagne Ramadan liée<Select value={campagne.source_ramadan || 'aucune'} onValueChange={v => setCampagne({ ...campagne, source_ramadan: v === 'aucune' ? '' : v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="aucune">Aucune</SelectItem>{data.campagnes.filter(c => c.evenement === 'ramadan').map(c => <SelectItem key={c.id} value={c.id}>{c.titre}</SelectItem>)}</SelectContent></Select></label>}
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={campagne.externe} onCheckedChange={v => setCampagne({ ...campagne, externe: v === true })} />Campagne externe · {nombre}/3 en {annee}</label>
        <Button className="w-fit" type="submit" disabled={busy || (campagne.externe && nombre >= 3)}>Enregistrer la campagne</Button>
      </form>}
      {nouveau && vue === 'dossiers' && <form onSubmit={ajouterDossier} className="mb-8 grid gap-4 border-y border-border py-6 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">Campagne<Select required value={dossier.campagne_id} onValueChange={v => setDossier({ ...dossier, campagne_id: v })}><SelectTrigger><SelectValue placeholder="Choisir une campagne" /></SelectTrigger><SelectContent>{data.campagnes.map(c => <SelectItem key={c.id} value={c.id}>{c.titre}</SelectItem>)}</SelectContent></Select></label>
        <label className="grid gap-1 text-sm">Nom du demandeur<Input required maxLength={150} value={dossier.nom} onChange={e => setDossier({ ...dossier, nom: e.target.value })} /></label>
        <label className="grid gap-1 text-sm">Matricule (membre du groupe)<Input maxLength={80} value={dossier.matricule} onChange={e => setDossier({ ...dossier, matricule: e.target.value })} /></label><label className="grid gap-1 text-sm">Contact<Input required maxLength={150} value={dossier.contact} onChange={e => setDossier({ ...dossier, contact: e.target.value })} /></label>
        <label className="grid gap-1 text-sm sm:col-span-2">Motif de la demande<Textarea required maxLength={4000} value={dossier.motif} onChange={e => setDossier({ ...dossier, motif: e.target.value })} /></label>
        <label className="grid gap-1 text-sm sm:col-span-2">Documents justificatifs obligatoires (PDF, JPG, PNG · 10 Mo par document)<Input required type="file" accept="application/pdf,image/jpeg,image/png" multiple onChange={e => setFiles(Array.from(e.target.files ?? []))} /></label>
        <Button className="w-fit" type="submit" disabled={busy || !dossier.campagne_id}>{busy ? 'Enregistrement…' : 'Enregistrer le dossier'}</Button>
      </form>}
      {vue === 'campagnes' ? <div className="divide-y divide-border">{data.campagnes.map(c => <article key={c.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div><h2 className="font-semibold">{c.titre}</h2><p className="text-sm text-muted-foreground">{c.ouverture} → {c.fermeture} · {c.externe ? 'Externe' : 'Interne'}</p></div>{c.evenement === 'eid' && c.source_ramadan && <Button variant="outline" disabled={busy} onClick={() => void action(async () => { const r = await reconduire({ data: { campagneId: c.id } }); toast.success(`${r.nombre} dossier(s) reconduit(s).`); }, 'Reconduction terminée.')}><RotateCcw />Reconduire les dossiers Ramadan retenus</Button>}</article>)}{!data.campagnes.length && <p className="py-8 text-muted-foreground">Aucune campagne enregistrée.</p>}</div> : <>
        <div className="mb-6 grid gap-3 sm:grid-cols-3"><Input aria-label="Rechercher un dossier" placeholder="Nom ou matricule" value={search} onChange={e => setSearch(e.target.value)} /><Select value={filtre} onValueChange={setFiltre}><SelectTrigger aria-label="Filtrer par campagne"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Toutes les campagnes</SelectItem>{data.campagnes.map(c => <SelectItem key={c.id} value={c.id}>{c.titre}</SelectItem>)}</SelectContent></Select><Select value={statut} onValueChange={setStatut}><SelectTrigger aria-label="Filtrer par statut"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Tous les statuts</SelectItem>{Object.entries(SSI_STATUTS).map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}</SelectContent></Select></div>
        <div className="divide-y divide-border">{liste.map(d => <article key={d.id} className="py-6"><div className="flex flex-wrap items-center gap-3"><h2 className="font-display text-xl font-bold">{d.nom}</h2><Badge variant="secondary">{SSI_STATUTS[d.statut as keyof typeof SSI_STATUTS]}</Badge>{d.source_dossier && <Badge variant="outline">Reconduit du Ramadan</Badge>}</div><p className="mt-1 text-sm text-muted-foreground">{d.matricule || 'Externe'} · {d.contact} · {data.campagnes.find(c => c.id === d.campagne_id)?.titre}</p><p className="mt-3 whitespace-pre-line">{d.motif}</p>{d.avis && <p className="mt-2 whitespace-pre-line text-sm"><strong>Avis :</strong> {d.avis}</p>}<div className="mt-4 flex flex-wrap gap-2">{d.pieces.map((path, i) => <Button key={path} size="sm" variant="outline" onClick={() => void ouvrirPiece(path)}><FileText />Justificatif {i + 1}</Button>)}<Button size="sm" variant="outline" disabled={busy} onClick={() => { setEdit(d.id); setAvis(d.avis); const val = Object.keys(SSI_STATUTS).find(s => s === d.statut); if (val && val in SSI_STATUTS) setEtat(val as keyof typeof SSI_STATUTS); }}>Examiner</Button></div>{edit === d.id && <form className="mt-4 grid gap-3 border-l-2 border-primary pl-4" onSubmit={e => { e.preventDefault(); void action(async () => { await decision({ data: { id: d.id, statut: etat, avis } }); setEdit(null); }, 'Avis enregistré.'); }}><Select value={etat} onValueChange={v => { if (v in SSI_STATUTS) setEtat(v as keyof typeof SSI_STATUTS); }}><SelectTrigger aria-label="Décision"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(SSI_STATUTS).map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}</SelectContent></Select><SSIResumeIA /><Textarea aria-label="Avis motivé" placeholder="Avis motivé" required={etat !== 'en_attente'} value={avis} onChange={e => setAvis(e.target.value)} /><div className="flex gap-2"><Button type="submit" disabled={busy}>Enregistrer l'avis</Button><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Annuler</Button></div></form>}</article>)}{!liste.length && <p className="py-8 text-muted-foreground">Aucun dossier.</p>}</div>
      </>}
    </div>
  </main>;
}