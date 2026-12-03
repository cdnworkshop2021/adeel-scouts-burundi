import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { UserPlus, ShieldCheck, KeyRound, Copy, Sparkles } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { listAccounts, createAccount, addAccountRole, resetAccountPassword, generateOnboardingSteps } from '@/lib/admin.functions';
import { ACCOUNT_ROLES, ROLE_LABELS, type AccountRole } from '@/lib/admin-access';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { UNITS } from '@/lib/units';
import { assignUnit } from '@/lib/units.functions';
import { SSIHabilitation } from '@/components/ssi-habilitations';

export const Route = createFileRoute('/_authenticated/administration')({
  head: () => ({ meta: [
    { title: 'Administration — Groupe Scout ADEEL' },
    { name: 'description', content: 'Gestion privée des comptes et rôles ADEEL.' },
    { property: 'og:title', content: 'Administration — Groupe Scout ADEEL' },
    { property: 'og:description', content: 'Administration privée du Groupe Scout ADEEL.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' },
  ] }), component: AdminPage,
});

function RoleSelect({ value, onChange }: { value: AccountRole; onChange: (v: AccountRole) => void }) {
  return <Select value={value} onValueChange={v => { const role = ACCOUNT_ROLES.find(r => r === v); if (role) onChange(role); }}>
    <SelectTrigger aria-label="Rôle"><SelectValue /></SelectTrigger>
    <SelectContent>{ACCOUNT_ROLES.map(r => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}</SelectContent>
  </Select>;
}
function AdminPage() {
  const fetch = useServerFn(listAccounts);
  const create = useServerFn(createAccount);
  const reset = useServerFn(resetAccountPassword);
  const onboard = useServerFn(generateOnboardingSteps);
  const [fonction, setFonction] = useState('');
  const [unite, setUnite] = useState('');
  const [notes, setNotes] = useState('');
  const [steps, setSteps] = useState<{ nom: string; list: string[]; loading: boolean; error?: string | undefined } | null>(null);
  async function runOnboarding(p: { nom: string; role: AccountRole; fonction: string; unite: string; notes: string }) {
    setSteps({ nom: p.nom, list: [], loading: true });
    try { const r = await onboard({ data: { nom: p.nom, role: p.role, fonction: p.fonction || undefined, unite: p.unite || undefined, notes: p.notes || undefined } }); setSteps({ nom: p.nom, list: r.steps, loading: false, error: 'error' in r ? r.error : undefined }); }
    catch { setSteps({ nom: p.nom, list: [], loading: false, error: 'Génération des étapes indisponible.' }); }
  }
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);
  const addRole = useServerFn(addAccountRole);
  const setUnit = useServerFn(assignUnit);
  const client = useQueryClient();
  const accounts = useQuery({ queryKey: ['admin-accounts'], queryFn: () => fetch(), retry: false });
  const [email, setEmail] = useState('');
  const [nom, setNom] = useState('');
  const [role, setRole] = useState<AccountRole>('responsable_unite');
  const [selected, setSelected] = useState<Record<string, AccountRole>>({});
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { setCreds(await create({ data: { email, nom, role } })); toast.success('Compte enregistré.'); void runOnboarding({ nom, role, fonction, unite, notes }); setEmail(''); setNom(''); setFonction(''); setUnite(''); setNotes(''); await client.invalidateQueries({ queryKey: ['admin-accounts'] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Création impossible.'); }
    finally { setBusy(false); }
  }
  async function assign(userId: string) {
    setBusy(true);
    try { await addRole({ data: { userId, role: selected[userId] ?? 'responsable_unite' } }); toast.success('Rôle attribué.'); await client.invalidateQueries({ queryKey: ['admin-accounts'] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Modification impossible.'); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-background">
    <header className="border-b border-border"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4"><h1 className="font-display text-2xl font-bold text-primary">Administration ADEEL</h1><Button variant="outline" asChild><Link to="/tableau-de-bord">Mon espace</Link></Button></div></header>
    <div className="mx-auto max-w-6xl px-5 py-8">
      {accounts.isPending ? <p>Chargement…</p> : accounts.error ? <p role="alert">Accès indisponible ou réservé aux administrateurs.</p> : <>
        <Button asChild variant="outline" className="mb-8"><Link to="/parametres">Paramètres du site et des dons</Link></Button>
        <section className="border-b border-border pb-8"><h2 className="mb-5 flex items-center gap-2 font-display text-xl font-bold"><UserPlus className="h-5 w-5" />Enregistrer un responsable</h2>
          <form onSubmit={submit} className="grid items-end gap-4 md:grid-cols-4">
            <div className="space-y-2"><Label htmlFor="account-name">Nom</Label><Input id="account-name" required maxLength={100} value={nom} onChange={e => setNom(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="account-email">Adresse e-mail</Label><Input id="account-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
            <div className="space-y-2"><Label>Rôle</Label><RoleSelect value={role} onChange={setRole} /></div>
            <div className="space-y-2"><Label htmlFor="account-fonction">Fonction (facultatif)</Label><Input id="account-fonction" maxLength={120} value={fonction} onChange={e => setFonction(e.target.value)} placeholder="ex. Chef de troupe adjoint" /></div>
            <div className="space-y-2"><Label htmlFor="account-unite">Unité (facultatif)</Label><Input id="account-unite" maxLength={60} value={unite} onChange={e => setUnite(e.target.value)} placeholder="Meute, Troupe, Grappe, Route…" /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="account-notes">Remarques (facultatif)</Label><Textarea id="account-notes" maxLength={500} rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Expérience, besoins de formation…" /></div>
            <Button disabled={busy} type="submit"><UserPlus />Enregistrer le compte</Button>
            <Button type="button" variant="outline" disabled={busy || !nom.trim() || steps?.loading} onClick={() => runOnboarding({ nom, role, fonction, unite, notes })}><Sparkles />Aperçu des étapes d'accueil</Button>
          </form>
        </section>
        {creds && <div role="alert" className="mt-6 rounded-lg border border-primary bg-card p-5">
          <h3 className="font-display text-lg font-bold text-primary">Identifiants à transmettre</h3>
          <p className="mt-2 text-sm">E-mail : <strong className="break-all">{creds.email}</strong></p>
          <p className="text-sm">Mot de passe provisoire : <strong className="font-mono">{creds.password}</strong></p>
          <p className="mt-2 text-sm text-muted-foreground">Ce mot de passe ne sera plus affiché. La personne devra le changer dès sa première connexion.</p>
          <div className="mt-3 flex gap-2"><Button size="sm" onClick={async () => { await navigator.clipboard.writeText(`Espace membres ADEEL\nE-mail : ${creds.email}\nMot de passe provisoire : ${creds.password}\nConnexion : ${window.location.origin}/auth`); toast.success('Identifiants copiés.'); }}><Copy />Copier</Button><Button size="sm" variant="outline" onClick={() => setCreds(null)}>Fermer</Button></div>
        </div>}
        {steps && <div className="mt-6 rounded-lg border border-border bg-card p-5" aria-live="polite">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-primary"><Sparkles className="h-5 w-5" />Étapes d'accueil pour {steps.nom}</h3>
          {steps.loading ? <p className="mt-2 text-sm text-muted-foreground">Préparation des étapes personnalisées…</p> : steps.error ? <p role="alert" className="mt-2 text-sm text-destructive">{steps.error}</p> : <>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">{steps.list.map((s, i) => <li key={i}>{s}</li>)}</ol>
            <div className="mt-3 flex gap-2"><Button size="sm" onClick={async () => { await navigator.clipboard.writeText(`Étapes d'accueil — ${steps.nom}\n` + steps.list.map((s, i) => `${i + 1}. ${s}`).join('\n')); toast.success('Étapes copiées.'); }}><Copy />Copier</Button><Button size="sm" variant="outline" onClick={() => setSteps(null)}>Fermer</Button></div>
            <p className="mt-2 text-xs text-muted-foreground">Proposition générée par Lovable AI : relisez-la avant de l'envoyer.</p>
          </>}
        </div>}
        <section className="pt-8"><h2 className="mb-5 font-display text-xl font-bold">Comptes et accès</h2><div className="divide-y divide-border">
          {accounts.data?.map(account => <article key={account.id} className="grid gap-4 py-5 md:grid-cols-[1fr_1fr_260px]">
            <div><h3 className="font-semibold">{`${account.prenom} ${account.nom}`.trim() || 'Compte sans nom'}</h3><p className="break-all text-sm text-muted-foreground">{account.email}</p><p className="text-sm text-muted-foreground">{account.confirmed ? 'Compte actif' : 'En attente'}</p></div>
            <div><p className="text-sm">{account.roles.map(r => ROLE_LABELS[r]).join(', ') || 'Aucun rôle'}</p>{account.roles.includes('responsable_unite') && <fieldset className="mt-3 space-y-2"><legend className="mb-2 text-sm font-semibold">Unités autorisées</legend>{UNITS.map(u => <label key={u.code} className="flex items-center gap-2 text-sm"><Checkbox checked={account.units.includes(u.code)} disabled={busy} onCheckedChange={async checked => { setBusy(true); try { await setUnit({ data: { userId: account.id, unit: u.code, assigned: checked === true } }); await client.invalidateQueries({ queryKey: ['admin-accounts'] }); await client.invalidateQueries({ queryKey: ['unit-dashboard'] }); toast.success('Affectation enregistrée.'); } catch { toast.error('Affectation impossible.'); } finally { setBusy(false); } }} />{u.name}</label>)}</fieldset>}</div>
            <div className="flex flex-col gap-2">{account.roles.includes('maitre') && <SSIHabilitation userId={account.id} />}<RoleSelect value={selected[account.id] ?? 'responsable_unite'} onChange={v => setSelected(s => ({ ...s, [account.id]: v }))} /><Button variant="outline" disabled={busy} onClick={() => assign(account.id)}><ShieldCheck />Ajouter ce rôle</Button><Button variant="ghost" disabled={busy} onClick={async () => { if (!confirm('Générer un nouveau mot de passe provisoire pour ce compte ?')) return; setBusy(true); try { setCreds(await reset({ data: { userId: account.id } })); } catch (e) { toast.error(e instanceof Error ? e.message : 'Réinitialisation impossible.'); } finally { setBusy(false); } }}><KeyRound />Nouveau mot de passe</Button></div>
          </article>)}
        </div></section>
      </>}
    </div>
  </main>;
}