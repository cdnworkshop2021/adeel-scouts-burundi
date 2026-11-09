import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { SiteLayout, PageTitle } from '@/components/site-layout';
import { supabase } from '@/integrations/supabase/client';
import { ssiHead } from '@/lib/ssi';
import logo from '@/assets/logo-adeel.jpeg.asset.json';

export const Route = createFileRoute('/social')({
  head: () => ssiHead('Social ADEEL', 'Actions sociales et solidarité du Groupe Scout Musulman ADEEL au Burundi.'),
  component: Social,
});
function Social() {
  const textes = useQuery({ queryKey: ['public', 'ssi_textes'], queryFn: async () => {
    const r = await supabase.from('ssi_textes').select('id,titre,contenu').eq('visible', true).is('deleted_at', null).order('ordre');
    if (r.error) throw r.error;
    return r.data;
  } });
  return <SiteLayout><PageTitle titre="Social ADEEL" sousTitre="Justice - Unité - Service" />
    <div className="mx-auto max-w-6xl px-5 py-12">
      <img src={logo.url} alt="Emblème officiel ADEEL" className="mb-8 h-24 w-24 object-contain" />
      {textes.isPending ? <p>Chargement…</p> : textes.error ? <p role="alert">Les informations sont momentanément indisponibles.</p> : textes.data?.length ? textes.data.map(t => <section key={t.id} className="border-b border-border py-8"><h2 className="font-display text-2xl font-bold text-primary">{t.titre}</h2><p className="mt-4 whitespace-pre-line">{t.contenu}</p></section>) : <p className="text-muted-foreground">Aucune annonce sociale publiée pour le moment.</p>}
    </div>
  </SiteLayout>;
}