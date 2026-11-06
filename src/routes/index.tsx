import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SiteLayout } from "@/components/site-layout";
import { dateFr, fetchArticles } from "@/lib/public-content";

function DernieresActualites() {
  const { data: articles = [] } = useQuery({ queryKey: ["public", "articles", "accueil"], queryFn: () => fetchArticles(3) });
  if (articles.length === 0) return null;
  return (
    <section id="actualites" className="mx-auto max-w-6xl px-5 py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-display text-3xl font-bold text-primary md:text-4xl">Dernières actualités</h2>
        <Link to="/actualites" className="font-semibold text-secondary underline">Toutes les actualités</Link>
      </div>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {articles.map((a) => (
          <article key={a.id} className="flex flex-col overflow-hidden rounded-xl bg-card shadow-sm">
            {a.image && <img src={a.image} alt={a.titre} className="aspect-video w-full object-cover" />}
            <div className="flex flex-1 flex-col p-6">
              <p className="text-sm font-semibold text-accent">{dateFr(a.publie_le)}</p>
              <h3 className="mt-1 font-display text-xl font-bold">{a.titre}</h3>
              <p className="mt-2 flex-1 whitespace-pre-line text-muted-foreground">{a.resume || a.contenu.slice(0, 180)}</p>
              <Link to="/actualites" hash={a.id} className="mt-4 font-semibold text-secondary underline">Lire l'article complet</Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
import logo from "@/assets/logo-adeel.jpeg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Groupe Scout ADEEL — Justice, Unité, Service" },
      {
        name: "description",
        content:
          "Groupe Scout ADEEL au Burundi : Louveteaux, Éclaireurs, Grappe et Routiers au service de la communauté.",
      },
      { property: "og:title", content: "Groupe Scout ADEEL — Justice, Unité, Service" },
      {
        property: "og:description",
        content: "Mouvement scout à caractère islamique au Burundi. Découvrez nos branches et nos valeurs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const branches = [
  { nom: "Louveteaux", ages: "8 – 11 ans", texte: "Découvrir, jouer et grandir ensemble." },
  { nom: "Éclaireurs", ages: "12 – 15 ans", texte: "Explorer la nature et apprendre l'autonomie." },
  { nom: "Grappe", ages: "16 – 18 ans", texte: "Prendre des responsabilités et mener des projets." },
  { nom: "Routiers", ages: "18 ans et plus", texte: "Servir la communauté et former les plus jeunes." },
];

const valeurs = [
  { titre: "Justice", texte: "Agir avec droiture et équité envers chacun." },
  { titre: "Unité", texte: "Avancer ensemble, dans la fraternité et le respect." },
  { titre: "Service", texte: "Se mettre au service de sa famille, de sa communauté et de son pays." },
];

function Index() {
  return (
    <SiteLayout>
        <section className="relative overflow-hidden bg-primary text-primary-foreground">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-[1.3fr_1fr] md:py-28">
            <div>
              <p className="mb-4 inline-block rounded-full bg-gold px-3 py-1 text-xs font-semibold uppercase tracking-widest text-foreground">
                Burundi
              </p>
              <h1 className="font-display text-5xl font-extrabold leading-[1.05] md:text-7xl">
                Justice.
                <br />
                Unité.
                <br />
                <span className="text-gold">Service.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg opacity-90">
                Le Groupe Scout ADEEL accompagne les jeunes dans leur croissance, guidés par la foi, la fraternité
                et l'engagement envers la communauté.
              </p>
            </div>
            <div className="flex justify-center">
              <div className="rounded-full bg-card p-4 shadow-2xl ring-8 ring-accent/40">
                <img src={logo.url} alt="Emblème du Groupe Scout ADEEL" className="h-64 w-64 rounded-full object-contain" />
              </div>
            </div>
          </div>
        </section>

        <DernieresActualites />

        <section id="valeurs" className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="font-display text-3xl font-bold text-primary md:text-4xl">Nos valeurs</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {valeurs.map((v) => (
              <div key={v.titre} className="rounded-xl border-t-4 border-secondary bg-card p-6 shadow-sm">
                <h3 className="font-display text-2xl font-bold text-secondary">{v.titre}</h3>
                <p className="mt-2 text-muted-foreground">{v.texte}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="branches" className="bg-muted py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="font-display text-3xl font-bold text-primary md:text-4xl">Nos branches</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {branches.map((b) => (
                <div key={b.nom} className="rounded-xl bg-card p-6 shadow-sm">
                  <p className="text-sm font-semibold text-accent">{b.ages}</p>
                  <h3 className="mt-1 font-display text-xl font-bold">{b.nom}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{b.texte}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="cisea" className="mx-auto max-w-6xl px-5 py-20">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-secondary p-8 text-secondary-foreground md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold">Soutenir le CISEA</h2>
              <p className="mt-2 opacity-90">Contribuez aux actions éducatives et solidaires.</p>
            </div>
            <a
              href="https://wa.me/25771920034?text=Bonjour%2C%20je%20souhaite%20soutenir%20le%20CISEA%20par%20un%20don."
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-gold px-5 py-3 font-semibold text-foreground transition hover:opacity-90"
            >
              Faire un don via WhatsApp
            </a>
          </div>
        </section>
    </SiteLayout>
  );
}
