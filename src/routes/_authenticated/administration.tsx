import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { UserPlus, ShieldCheck } from 'lucide-react';
import { listAccounts, inviteAccount, addAccountRole } from '@/lib/admin.functions';
import { ACCOUNT_ROLES, ROLE_LABELS, type AccountRole } from '@/lib/admin-access';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { UNITS } from '@/lib/units';
import { assignUnit } from '@/lib/units.functions';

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
  const invite = useServerFn(inviteAccount);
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
    try { await invite({ data: { email, nom, role, origin: window.location.origin } }); toast.success('Invitation envoyée.'); setEmail(''); setNom(''); await client.invalidateQueries({ queryKey: ['admin-accounts'] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Invitation impossible.'); }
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
        <section className="border-b border-border pb-8"><h2 className="mb-5 flex items-center gap-2 font-display text-xl font-bold"><UserPlus className="h-5 w-5" />Inviter un responsable</h2>
          <form onSubmit={submit} className="grid items-end gap-4 md:grid-cols-4">
            <div className="space-y-2"><Label htmlFor="account-name">Nom</Label><Input id="account-name" required maxLength={100} value={nom} onChange={e => setNom(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="account-email">Adresse e-mail</Label><Input id="account-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
            <div className="space-y-2"><Label>Rôle</Label><RoleSelect value={role} onChange={setRole} /></div>
            <Button disabled={busy} type="submit"><UserPlus />Envoyer l’invitation</Button>
          </form>
        </section>
        <section className="pt-8"><h2 className="mb-5 font-display text-xl font-bold">Comptes et accès</h2><div className="divide-y divide-border">
          {accounts.data?.map(account => <article key={account.id} className="grid gap-4 py-5 md:grid-cols-[1fr_1fr_260px]">
            <div><h3 className="font-semibold">{`${account.prenom} ${account.nom}`.trim() || 'Compte sans nom'}</h3><p className="break-all text-sm text-muted-foreground">{account.email}</p><p className="text-sm text-muted-foreground">{account.confirmed ? 'Compte actif' : 'Invitation en attente'}</p></div>
            <div><p className="text-sm">{account.roles.map(r => ROLE_LABELS[r]).join(', ') || 'Aucun rôle'}</p>{account.roles.includes('responsable_unite') && <fieldset className="mt-3 space-y-2"><legend className="mb-2 text-sm font-semibold">Unités autorisées</legend>{UNITS.map(u => <label key={u.code} className="flex items-center gap-2 text-sm"><Checkbox checked={account.units.includes(u.code)} disabled={busy} onCheckedChange={async checked => { setBusy(true); try { await setUnit({ data: { userId: account.id, unit: u.code, assigned: checked === true } }); await client.invalidateQueries({ queryKey: ['admin-accounts'] }); await client.invalidateQueries({ queryKey: ['unit-dashboard'] }); toast.success('Affectation enregistrée.'); } catch { toast.error('Affectation impossible.'); } finally { setBusy(false); } }} />{u.name}</label>)}</fieldset>}</div>
            <div className="flex flex-col gap-2"><RoleSelect value={selected[account.id] ?? 'responsable_unite'} onChange={v => setSelected(s => ({ ...s, [account.id]: v }))} /><Button variant="outline" disabled={busy} onClick={() => assign(account.id)}><ShieldCheck />Ajouter ce rôle</Button></div>
          </article>)}
        </div></section>
      </>}
    </div>
  </main>;
}