import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery, queryOptions } from '@tanstack/react-query';
import { SiteLayout, PageTitle } from '@/components/site-layout';
import { getSocialTextes } from '@/lib/ssi.functions';
import { ssiHead } from '@/lib/ssi';
import logo from '@/assets/logo-adeel.jpeg.asset.json';
import { SSIPublicForm } from '@/components/ssi-public-form';

const options = queryOptions({ queryKey: ['public', 'ssi_textes'], queryFn: () => getSocialTextes() });
export const Route = createFileRoute('/social')({
  loader: ({ context }) => context.queryClient.ensureQueryData(options),
  head: () => ssiHead('Social ADEEL', 'Actions sociales et solidarité du Groupe Scout Musulman ADEEL au Burundi.'),
  component: Social,
});
function Social() {
  const textes = useSuspenseQuery(options);
  return <SiteLayout><PageTitle titre="Social ADEEL" sousTitre="Justice - Unité - Service" />
    <div className="mx-auto max-w-6xl px-5 py-12">
      <img src={logo.url} alt="Emblème officiel ADEEL" className="mb-8 h-24 w-24 object-contain" />
      {textes.data.textes.length ? textes.data.textes.map(t => <section key={t.id} className="border-b border-border py-8"><h2 className="font-display text-2xl font-bold text-primary">{t.titre}</h2><p className="mt-4 whitespace-pre-line">{t.contenu}</p></section>) : <p className="text-muted-foreground">Aucune annonce sociale publiée pour le moment.</p>}
      <SSIPublicForm campagnes={textes.data.campagnes} />
    </div>
  </SiteLayout>;
}