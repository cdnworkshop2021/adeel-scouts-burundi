import { createFileRoute, Link } from '@tanstack/react-router';
import { UnitDashboard, unitDashboardOptions } from '@/components/unit-dashboard';
import { Button } from '@/components/ui/button';
import logo from '@/assets/logo-adeel.jpeg.asset.json';

export const Route = createFileRoute('/_authenticated/unites')({
  head: () => ({ meta: [
    { title: 'Mes unités — Groupe Scout ADEEL' },
    { name: 'description', content: 'Registre privé des membres et calendrier des unités ADEEL.' },
    { property: 'og:title', content: 'Mes unités — Groupe Scout ADEEL' },
    { property: 'og:description', content: 'Suivi sécurisé des unités du Groupe Scout ADEEL.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(unitDashboardOptions),
  component: UnitsPage,
});
function UnitsPage() {
  return <main className="min-h-screen bg-background"><header className="border-b border-border"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="flex items-center gap-3"><img src={logo.url} alt="Groupe Scout ADEEL" className="h-12 w-12 object-contain" /><h1 className="font-display text-2xl font-bold text-primary">Unités ADEEL</h1></div><Button asChild variant="outline"><Link to="/tableau-de-bord">Mon espace</Link></Button></div></header><div className="mx-auto max-w-6xl px-5 pb-12"><UnitDashboard /></div></main>;
}