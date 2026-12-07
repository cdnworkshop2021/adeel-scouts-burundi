import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useSuspenseQuery, useQueryClient, queryOptions } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Users, CalendarDays, Plus, Pencil, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { getUnitDashboard, saveUnitMember, saveUnitActivity } from '@/lib/units.functions';
import { UNITS, type UnitCode } from '@/lib/units';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

export const unitDashboardOptions = queryOptions({ queryKey: ['unit-dashboard'], queryFn: () => getUnitDashboard(), staleTime: 30_000 });

// Reprendre les liens du cockpit en contrôlant toujours le périmètre réel chargé par le serveur.
export function UnitDashboard({ compact = false, initialUnit, initialTab, initialAction }: { compact?: boolean; initialUnit?: UnitCode | undefined; initialTab?: 'members' | 'activities' | undefined; initialAction?: 'member' | 'activity' | undefined }) {
  const { data } = useSuspenseQuery(unitDashboardOptions);
  const client = useQueryClient();
  const saveMember = useServerFn(saveUnitMember);
  const saveActivity = useServerFn(saveUnitActivity);
  // Ne sélectionner une branche demandée que si le serveur confirme son accès.
  const startingUnit = data.units.find(u => u.code === initialUnit);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Bujumbura', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const [selected, setSelected] = useState<UnitCode | 'all'>(startingUnit?.code ?? 'all');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('actif');
  const [busy, setBusy] = useState(false);
  const [member, setMember] = useState<{ id?: string; unit_code: UnitCode; nom: string; prenom: string; subgroup: string; joined_on: string; status: 'actif' | 'archive' } | null>(() => initialAction === 'member' && startingUnit?.writable ? { unit_code: startingUnit.code, nom: '', prenom: '', subgroup: '', joined_on: today, status: 'actif' } : null);
  const [activity, setActivity] = useState<{ unit_code: UnitCode; titre: string; activity_on: string; lieu: string } | null>(() => initialAction === 'activity' && startingUnit?.writable ? { unit_code: startingUnit.code, titre: '', activity_on: today, lieu: '' } : null);
  const unit = data.units.find(u => u.code === selected) ?? (data.units.length === 1 ? data.units[0] : undefined);
  const writable = unit?.writable ?? false;
  const members = data.members.filter(m => !unit || m.unit_code === unit.code);
  const activities = data.activities.filter(a => !unit || a.unit_code === unit.code);
  const visible = members.filter(m => m.status === status && `${m.prenom} ${m.nom} ${m.subgroup}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr')));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { if (member) await saveMember({ data: member }); else if (activity) await saveActivity({ data: activity }); await Promise.all([client.invalidateQueries({ queryKey: ['unit-dashboard'] }), client.invalidateQueries({ queryKey: ['cockpit'] })]); setMember(null); setActivity(null); toast.success('Enregistrement effectué.'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Enregistrement impossible.'); }
    finally { setBusy(false); }
  }
  if (!data.units.length) return <section className="mt-8 border-t border-border py-8"><h2 className="font-display text-xl font-bold">Mes unités</h2><p className="mt-2 text-muted-foreground">Aucune unité accessible. Une affectation par l’administration est nécessaire.</p></section>;
  return <section className="mt-8">
    <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="font-display text-2xl font-bold text-primary">{unit?.name ?? 'Vue globale des unités'}</h2>{compact ? <Button asChild variant="outline"><Link to="/unites">Ouvrir les unités<ArrowRight /></Link></Button> : <Select value={unit?.code ?? 'all'} onValueChange={v => { const found = UNITS.find(u => u.code === v); setSelected(found?.code ?? 'all'); }}><SelectTrigger className="w-56" aria-label="Unité"><SelectValue /></SelectTrigger><SelectContent>{data.units.length > 1 && <SelectItem value="all">Toutes les unités</SelectItem>}{data.units.map(u => <SelectItem key={u.code} value={u.code}>{u.name}</SelectItem>)}</SelectContent></Select>}</div>
    <div className="my-6 grid grid-cols-2 gap-6 border-y border-border py-6"><div><Users className="mb-2 h-5 w-5 text-secondary" /><p className="font-display text-3xl font-bold">{members.filter(m => m.status === 'actif').length}</p><p className="text-muted-foreground">Membres actifs</p></div><div><CalendarDays className="mb-2 h-5 w-5 text-secondary" /><p className="font-display text-3xl font-bold">{activities.filter(a => a.activity_on >= today).length}</p><p className="text-muted-foreground">Activités à venir</p></div></div>
    {compact ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{data.units.map(u => <Link to="/unites" key={u.code} className="rounded-lg border border-border bg-card p-5"><h3 className="font-display text-lg font-bold">{u.name}</h3><p className="text-sm text-secondary">{u.branch}</p><p className="mt-4 text-sm">{data.members.filter(m => m.unit_code === u.code && m.status === 'actif').length} membres actifs</p></Link>)}</div> : <Tabs defaultValue={initialTab ?? (initialAction === "activity" ? "activities" : "members")}>
      <TabsList><TabsTrigger value="members">Membres</TabsTrigger><TabsTrigger value="activities">Activités & calendrier</TabsTrigger></TabsList>
      <TabsContent value="members"><div className="my-5 flex flex-wrap gap-3"><Input className="max-w-xs" aria-label="Rechercher un membre" placeholder="Rechercher un membre" value={search} onChange={e => setSearch(e.target.value)} /><Select value={status} onValueChange={setStatus}><SelectTrigger className="w-40" aria-label="Statut des membres"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="actif">Actifs</SelectItem><SelectItem value="archive">Archivés</SelectItem></SelectContent></Select>{writable && unit && <Button onClick={() => setMember({ unit_code: unit.code, nom: '', prenom: '', subgroup: '', joined_on: today, status: 'actif' })}><Plus />Ajouter un membre</Button>}</div>
      <div className="divide-y divide-border">{visible.map(m => <article className="flex items-center justify-between gap-3 py-4" key={m.id}><div><h3 className="font-semibold">{m.prenom} {m.nom}</h3><p className="text-sm text-muted-foreground">{UNITS.find(u => u.code === m.unit_code)?.name} · {m.subgroup || 'Sans sous-groupe'}</p></div>{data.units.find(u => u.code === m.unit_code)?.writable && <Button variant="ghost" size="icon" aria-label={`Modifier ${m.prenom} ${m.nom}`} title="Modifier le membre" onClick={() => { const code = UNITS.find(u => u.code === m.unit_code)?.code; if (code) setMember({ ...m, unit_code: code, status: m.status === 'archive' ? 'archive' : 'actif' }); }}><Pencil /></Button>}</article>)}{!visible.length && <p className="py-8 text-muted-foreground">Aucun membre correspondant.</p>}</div></TabsContent>
      <TabsContent value="activities"><div className="my-5">{writable && unit && <Button onClick={() => setActivity({ unit_code: unit.code, titre: '', activity_on: today, lieu: '' })}><Plus />Ajouter une activité</Button>}</div><div className="divide-y divide-border">{activities.map(a => <article key={a.id} className="py-4"><h3 className="font-semibold">{a.titre}</h3><p className="text-sm text-muted-foreground">{new Intl.DateTimeFormat('fr', { dateStyle: 'long' }).format(new Date(`${a.activity_on}T12:00:00`))} · {UNITS.find(u => u.code === a.unit_code)?.name}{a.lieu && ` · ${a.lieu}`}</p></article>)}{!activities.length && <p className="py-8 text-muted-foreground">Aucune activité enregistrée.</p>}</div></TabsContent>
    </Tabs>}
    <Dialog open={!!member || !!activity} onOpenChange={open => { if (!open && !busy) { setMember(null); setActivity(null); } }}><DialogContent><DialogHeader><DialogTitle>{member ? (member.id ? 'Modifier le membre' : 'Ajouter un membre') : 'Ajouter une activité'}</DialogTitle></DialogHeader><form className="space-y-4" onSubmit={submit}>
      {member && <><div><Label htmlFor="member-last">Nom</Label><Input id="member-last" required maxLength={100} value={member.nom} onChange={e => setMember({ ...member, nom: e.target.value })} /></div><div><Label htmlFor="member-first">Prénom</Label><Input id="member-first" maxLength={100} value={member.prenom} onChange={e => setMember({ ...member, prenom: e.target.value })} /></div><div><Label htmlFor="member-group">{UNITS.find(u => u.code === member.unit_code)?.subgroup}</Label><Input id="member-group" maxLength={100} value={member.subgroup} onChange={e => setMember({ ...member, subgroup: e.target.value })} /></div><div><Label htmlFor="member-date">Date d’adhésion</Label><Input id="member-date" required type="date" value={member.joined_on} onChange={e => setMember({ ...member, joined_on: e.target.value })} /></div><Select value={member.status} onValueChange={v => setMember({ ...member, status: v === 'archive' ? 'archive' : 'actif' })}><SelectTrigger aria-label="Statut du membre"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="actif">Actif</SelectItem><SelectItem value="archive">Archivé</SelectItem></SelectContent></Select></>}
      {activity && <><div><Label htmlFor="activity-title">Intitulé</Label><Input id="activity-title" required maxLength={150} value={activity.titre} onChange={e => setActivity({ ...activity, titre: e.target.value })} /></div><div><Label htmlFor="activity-date">Date</Label><Input id="activity-date" required type="date" value={activity.activity_on} onChange={e => setActivity({ ...activity, activity_on: e.target.value })} /></div><div><Label htmlFor="activity-place">Lieu</Label><Input id="activity-place" maxLength={150} value={activity.lieu} onChange={e => setActivity({ ...activity, lieu: e.target.value })} /></div></>}
      <Button type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Button>
    </form></DialogContent></Dialog>
  </section>;
}