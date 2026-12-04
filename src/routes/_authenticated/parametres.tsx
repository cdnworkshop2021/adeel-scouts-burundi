import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Settings } from 'lucide-react';
import { siteSettingsOptions, privateNavigationOptions } from '@/lib/site-settings-query';
import { SiteSettingsForm } from '@/components/site-settings-form';
import { DonsAdmin } from '@/components/dons-admin';
// Ajouter les réglages administrables des cartes du cockpit.
import { BranchSettingsForm } from '@/components/branch-settings-form';
// Précharger les réglages des branches uniquement pour les administrateurs.
import { branchSettingsOptions } from '@/lib/cockpit-query';

export const Route = createFileRoute('/_authenticated/parametres')({
  head: () => ({ meta: [
    { title: 'Paramètres du site — Groupe Scout ADEEL' },
    { name: 'description', content: 'Gestion privée des coordonnées officielles et des dons du Groupe Scout ADEEL.' },
    { property: 'og:title', content: 'Paramètres du site — Groupe Scout ADEEL' },
    { property: 'og:description', content: 'Paramètres administratifs du site ADEEL.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' },
  ] }),
  loader: async ({ context }) => {
    const nav = await context.queryClient.ensureQueryData(privateNavigationOptions);
    // Ne pas charger les réglages privés si le compte n'est pas administrateur.
    if (nav.access.settings) await Promise.all([context.queryClient.ensureQueryData(siteSettingsOptions), context.queryClient.ensureQueryData(branchSettingsOptions)]);
  },
  component: SettingsPage,
});

function SettingsPage() {
  const { data: nav } = useSuspenseQuery(privateNavigationOptions);
  return <main className="mx-auto max-w-4xl px-5 py-8"><h1 className="flex items-center gap-3 font-display text-3xl font-bold text-primary"><Settings className="size-7 shrink-0" />Paramètres du site</h1>
    {!nav.access.settings ? <p role="alert" className="mt-6 text-muted-foreground">Réservé aux administrateurs.</p> : <SettingsContent />}
  </main>;
}
function SettingsContent() {
  const { data } = useSuspenseQuery(siteSettingsOptions);
  // Conserver les coordonnées et les dons, puis ajouter la configuration des branches.
  return <><SiteSettingsForm initial={data} /><DonsAdmin /><BranchSettingsForm /></>;
}