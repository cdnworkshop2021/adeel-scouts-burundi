// Réutiliser les liens internes du routeur du projet.
import { Link } from '@tanstack/react-router';
// Actualiser les chiffres depuis le serveur sans réinitialiser les autres écrans.
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
// Conserver uniquement les choix de présentation dans l'état local.
import { useState } from 'react';
// Utiliser des symboles familiers pour les branches et les actions du cockpit.
import { Users, UserPlus, CalendarPlus, ClipboardCheck, Wallet, ShieldCheck, HeartHandshake, FileBarChart, ArrowUpRight, RefreshCw, CalendarDays, PawPrint, Compass, Sprout, Route as RouteIcon, LockKeyhole, CheckCircle2, Clock3 } from 'lucide-react';
// Réutiliser les contrôles et les couleurs sémantiques du site.
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
// Conserver la fonctionnalité existante de modification du compte.
import { AccountSettings } from '@/components/account-settings';
// Charger les indicateurs privés avec la même requête que le chargement de la page.
import { cockpitOptions } from '@/lib/cockpit-query';
// Préserver la précision des montants BIF et les identifiants de branches existants.
import { cockpitBIF } from '@/lib/cockpit';
import type { UnitCode } from '@/lib/units';
// Reprendre les appellations de rôles existantes sans inventer de super-admin.
import { ROLE_LABELS } from '@/lib/admin-access';

// Distinguer les branches par les couleurs et icônes du système visuel ADEEL.
const branchAppearance = {
  meute: { icon: PawPrint, tone: 'text-primary', border: 'border-t-primary' },
  troupe: { icon: Compass, tone: 'text-secondary', border: 'border-t-secondary' },
  grappe: { icon: Sprout, tone: 'text-accent', border: 'border-t-accent' },
  route: { icon: RouteIcon, tone: 'text-gold', border: 'border-t-gold' },
};

// Afficher le cockpit à partir de données réellement chargées et autorisées.
export function Cockpit() {
  // Lire la synthèse privée préparée par le chargement de la page.
  const { data, isFetching } = useSuspenseQuery(cockpitOptions);
  // Fournir une actualisation explicite en plus du rafraîchissement automatique.
  const client = useQueryClient();
  // Proposer comme branche de travail la première branche que l'utilisateur peut gérer.
  const [selected, setSelected] = useState<UnitCode | ''>(data.actions.writable[0] ?? '');
  // Vérifier aussi le choix courant pour ne jamais diriger une création vers une unité interdite.
  const workUnit = data.actions.writable.find(code => code === selected) ?? data.actions.writable[0];
  // Réutiliser les noms de branches administrés pour les quatre indicateurs d'effectifs.
  const name = (code: UnitCode) => data.branches.find(branch => branch.code === code)?.name ?? ROLE_FALLBACK[code];
  // Définir les douze indicateurs approuvés dans leur ordre de lecture.
  const metrics = [
    { label: 'Effectif actif total', value: data.metrics.members_total, group: 'Effectifs' },
    { label: name('meute'), value: data.metrics.meute, group: 'Effectifs' },
    { label: name('troupe'), value: data.metrics.troupe, group: 'Effectifs' },
    { label: name('grappe'), value: data.metrics.grappe, group: 'Effectifs' },
    { label: name('route'), value: data.metrics.route, group: 'Effectifs' },
    { label: 'Dépenses enregistrées', value: data.metrics.expenses_total, group: 'Finances' },
    { label: 'Montant approuvé', value: data.metrics.approved_amount, group: 'Finances', money: true },
    { label: 'Dépenses en attente', value: data.metrics.pending_expenses, group: 'Finances' },
    { label: 'Montant en attente', value: data.metrics.pending_amount, group: 'Finances', money: true },
    { label: 'Dossiers SSI', value: data.metrics.ssi_total, group: 'Social' },
    { label: 'Dossiers SSI ouverts', value: data.metrics.ssi_open, group: 'Social' },
    { label: 'Dossiers SSI clôturés', value: data.metrics.ssi_closed, group: 'Social' },
  ];
  // Représenter les huit actions convenues, sans rendre fonctionnels les modules des phases suivantes.
  const actions = [
    { id: 'member', label: 'Enregistrer un membre', icon: UserPlus, allowed: data.actions.register, to: '/unites' as const, search: { unit: workUnit, action: 'member' as const } },
    { id: 'members', label: 'Gérer les membres', icon: Users, allowed: data.actions.members, to: '/unites' as const, search: { unit: workUnit } },
    { id: 'activity', label: 'Planifier une activité', icon: CalendarPlus, allowed: data.actions.activity, to: '/unites' as const, search: { unit: workUnit, action: 'activity' as const, tab: 'activities' as const } },
    { id: 'attendance', label: 'Enregistrer les présences', icon: ClipboardCheck, allowed: false, planned: true, to: '/unites' as const },
    { id: 'expense', label: 'Saisir une dépense', icon: Wallet, allowed: data.actions.expense, to: '/tresorerie' as const },
    { id: 'validate', label: 'Valider les dépenses', icon: ShieldCheck, allowed: data.actions.validate, to: '/tresorerie' as const },
    { id: 'ssi', label: 'Gérer les dossiers SSI', icon: HeartHandshake, allowed: data.actions.ssi, to: '/ssi' as const },
    { id: 'reports', label: 'Rapports & bilans', icon: FileBarChart, allowed: false, planned: true, to: '/unites' as const },
  ];
  // Présenter un en-tête unique à l'intérieur du menu latéral déjà installé.
  return <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-7 lg:py-8">
    {/* La marque et la responsabilité sont visibles sans répéter la barre de navigation. */}
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
      <div className="min-w-0">
        <p className="mb-1 text-sm font-semibold text-secondary">Groupe Scout ADEEL · Justice - Unité - Service</p>
        <h1 className="font-display text-3xl font-bold">{data.roles.includes('chef_groupe') ? 'Cockpit du Chef de Groupe' : 'Mon tableau de bord'}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{data.name || 'Mon espace'} · {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Africa/Bujumbura' }).format(new Date(`${data.today}T12:00:00+02:00`))}</p>
      </div>
      {/* Le bouton utilise un symbole connu et annonce sa fonction au survol et au lecteur d'écran. */}
      <div className="flex items-center gap-3"><span className="text-xs text-muted-foreground">Actualisé à {new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Bujumbura' }).format(new Date(data.updated_at))}</span><Button variant="outline" size="icon" title="Actualiser les indicateurs" aria-label="Actualiser les indicateurs" disabled={isFetching} onClick={() => client.invalidateQueries({ queryKey: ['cockpit'] })}><RefreshCw className={isFetching ? 'animate-spin motion-reduce:animate-none' : ''} /></Button></div>
    </header>
    {/* Le profil reste disponible sans occuper le premier écran opérationnel. */}
    <Tabs defaultValue="overview" className="mt-5">
      <TabsList><TabsTrigger value="overview">Vue d'ensemble</TabsTrigger><TabsTrigger value="profile">Mon profil</TabsTrigger></TabsList>
      <TabsContent value="overview" className="mt-6 space-y-8">
        {/* Les douze chiffres ne contiennent aucune donnée de démonstration. */}
        <section aria-label="Douze indicateurs du Groupe">
          <div className="mb-4 flex items-center gap-2"><span className="size-2 rounded-full bg-accent" /><h2 className="font-display text-lg font-bold">Le Groupe en chiffres</h2></div>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">{metrics.map((metric, index) => <div key={index} data-testid="cockpit-metric" className="min-w-0 rounded-lg border border-border bg-card px-4 py-4">
            <dt className="text-sm text-muted-foreground"><span className="mb-2 block text-xs font-semibold uppercase text-secondary">{metric.group}</span>{metric.label}</dt>
            <dd className="mt-2 break-words font-display text-2xl font-bold tabular-nums">{metric.value === null ? <span className="inline-flex items-center gap-1 text-sm font-normal text-muted-foreground"><LockKeyhole className="size-3" />Accès réservé</span> : metric.money && typeof metric.value === 'string' ? <span className="text-lg">{cockpitBIF(metric.value)}</span> : metric.value}</dd>
          </div>)}</dl>
        </section>
        {/* Les cartes de branches reprennent le périmètre réel, sans créer de branches supplémentaires. */}
        <section aria-labelledby="branches-title">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="branches-title" className="font-display text-xl font-bold">Nos branches</h2>{data.actions.members && <Button variant="ghost" size="sm" asChild><Link to="/unites">Toutes mes unités<ArrowUpRight /></Link></Button>}</div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{data.branches.map(branch => {
            // L'identité graphique ne change pas les autorisations de la branche.
            const appearance = branchAppearance[branch.code];
            // Choisir l'icône sans introduire de photographies de mineurs dans le cockpit.
            const Icon = appearance.icon;
            // Le lien sélectionne directement la branche accessible dans le registre existant.
            return <Link key={branch.code} to="/unites" search={{ unit: branch.code }} className={`min-w-0 rounded-lg border border-t-4 border-border bg-card p-5 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${appearance.border}`}>
              <div className="flex items-center justify-between"><Icon className={`size-7 ${appearance.tone}`} /><ArrowUpRight className="size-4 text-muted-foreground" /></div>
              <h3 className="mt-4 font-display text-xl font-bold">{branch.name}</h3><p className="text-sm text-muted-foreground">{branch.branch}</p>
              <div className="my-4 flex flex-wrap items-baseline gap-2"><strong className="font-display text-3xl tabular-nums">{branch.members}</strong><span className="text-sm">membres actifs</span></div>
              <p className="text-sm">{branch.subgroups} {branch.subgroup_label.toLocaleLowerCase('fr')} renseignées</p>
              <p className="mt-2 break-words text-sm text-muted-foreground">{branch.leader_name || 'Responsable non renseigné'}</p>
              <div className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground"><p>{branch.upcoming} activités à venir</p><p className="mt-1 line-clamp-2">{branch.recent_activity || 'Aucune activité enregistrée'}</p></div>
            </Link>;
          })}</div>
          {/* Un accès absent ne se transforme pas en quatre fausses cartes vides. */}
          {data.branches.length === 0 && <p className="py-4 text-muted-foreground">Aucune unité affectée à votre compte.</p>}
        </section>
        {/* Les huit emplacements restent lisibles ; les actions interdites ne sont jamais des liens exécutables. */}
        <section aria-labelledby="actions-title">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="actions-title" className="font-display text-xl font-bold">Actions rapides</h2>{workUnit && <Select value={workUnit} onValueChange={value => { const code = data.actions.writable.find(unit => unit === value); if (code) setSelected(code); }}><SelectTrigger className="w-52" aria-label="Branche de travail"><SelectValue /></SelectTrigger><SelectContent>{data.branches.filter(branch => data.actions.writable.includes(branch.code)).map(branch => <SelectItem key={branch.code} value={branch.code}>{branch.name}</SelectItem>)}</SelectContent></Select>}</div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{actions.map(action => <div key={action.id} className="min-w-0">
            {action.allowed ? <Button variant="outline" asChild className="h-auto min-h-16 w-full justify-start rounded-lg px-4 py-3 text-left"><Link to={action.to} {...('search' in action ? { search: action.search } : {})}><action.icon className="size-5 shrink-0 text-secondary" /><span className="whitespace-normal">{action.label}</span></Link></Button> : <Button variant="outline" disabled className="h-auto min-h-16 w-full justify-start rounded-lg px-4 py-3 text-left disabled:opacity-70"><action.icon className="size-5 shrink-0" /><span className="min-w-0 whitespace-normal">{action.label}<span className="mt-1 block text-xs font-normal">{action.planned ? 'Phase suivante' : action.id === 'expense' ? 'Réservé au Trésorier' : 'Accès réservé'}</span></span></Button>}
          </div>)}</div>
        </section>
        {/* Le calendrier et les points d'attention sont des sections ouvertes, pas des cartes imbriquées. */}
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="calendar-title"><h2 id="calendar-title" className="mb-4 flex items-center gap-2 font-display text-xl font-bold"><CalendarDays className="size-5 text-secondary" />Prochaines activités</h2><div className="divide-y divide-border">{data.activities.map(activity => <Link key={activity.id} to="/unites" search={{ unit: activity.unit_code, tab: 'activities' }} className="flex items-start gap-4 py-4"><div className="w-12 shrink-0 text-center"><strong className="block font-display text-2xl">{activity.activity_on.slice(8)}</strong><span className="text-xs uppercase text-muted-foreground">{new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(`${activity.activity_on}T12:00:00`))}</span></div><div className="min-w-0"><h3 className="font-semibold">{activity.titre}</h3><p className="text-sm text-muted-foreground">{name(activity.unit_code)}{activity.lieu ? ` · ${activity.lieu}` : ''}</p></div><ArrowUpRight className="ml-auto size-4 shrink-0 text-muted-foreground" /></Link>)}{data.activities.length === 0 && <p className="border-t border-border py-6 text-sm text-muted-foreground">Aucune activité planifiée à venir.</p>}</div></section>
          <section aria-labelledby="attention-title"><h2 id="attention-title" className="mb-4 font-display text-xl font-bold">Points d'attention</h2><div className="divide-y divide-border border-t border-border">
            {/* Aucun dossier personnel ni détail de dépense n'est exposé dans ces alertes agrégées. */}
            {data.metrics.pending_expenses !== null && <div className="flex items-start gap-3 py-4"><Clock3 className="mt-1 size-5 shrink-0 text-secondary" /><div><p className="font-semibold">{data.metrics.pending_expenses} dépenses en attente</p>{data.actionable_expenses !== null && <p className="text-sm text-muted-foreground">{data.actionable_expenses} peuvent être traitées par votre compte</p>}</div></div>}
            {data.metrics.ssi_open !== null && <div className="flex items-start gap-3 py-4"><HeartHandshake className="mt-1 size-5 shrink-0 text-primary" /><div><p className="font-semibold">{data.metrics.ssi_open} dossiers SSI ouverts</p>{data.actions.ssi && <Link to="/ssi" className="text-sm text-secondary underline">Consulter le registre SSI</Link>}</div></div>}
            {data.metrics.pending_expenses === null && data.metrics.ssi_open === null && <p className="py-5 text-sm text-muted-foreground">Les points financiers et sociaux sont réservés aux responsables habilités.</p>}
            <p className="flex items-center gap-2 py-4 text-xs text-muted-foreground"><CheckCircle2 className="size-4 shrink-0 text-accent" />Dernière lecture : {new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Bujumbura' }).format(new Date(data.updated_at))}</p>
          </div></section>
        </div>
      </TabsContent>
      {/* Le profil conserve toutes les fonctions existantes de mise à jour de l'identité. */}
      <TabsContent value="profile" className="mt-6"><h2 className="font-display text-xl font-bold">{data.name || 'Mon compte'}</h2><p className="mt-2 break-all text-muted-foreground">{data.email}</p><div className="mt-4 flex flex-wrap gap-2">{data.roles.map(role => <Badge key={role} variant="secondary">{ROLE_LABELS[role]}</Badge>)}</div><AccountSettings initialName={data.name} initialEmail={data.email} /></TabsContent>
    </Tabs>
  </main>;
}

// Utiliser les identifiants stables lorsqu'une branche n'est pas accessible, sans inventer de données.
const ROLE_FALLBACK: Record<UnitCode, string> = { meute: 'Meute', troupe: 'Troupe', grappe: 'Grappe', route: 'Route' };