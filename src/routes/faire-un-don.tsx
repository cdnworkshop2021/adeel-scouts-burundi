import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageTitle } from "@/components/site-layout";
import { useDonsConfig, lienWhatsApp } from "@/lib/dons";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/faire-un-don")({
  head: () => ({ meta: [
    { title: "Faire un don — Groupe Scout ADEEL" },
    { name: "description", content: "Vos dons soutiennent le Groupe Scout ADEEL : activités, formation des jeunes et matériel." },
    { property: "og:title", content: "Faire un don — Groupe Scout ADEEL" },
    { property: "og:description", content: "Soutenez les jeunes scouts du Groupe Scout ADEEL au Burundi." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: DonPage,
});

function DonPage() {
  const { data, isPending } = useDonsConfig();
  const wa = data ? lienWhatsApp(data.whatsapp) : "";
  return (
    <SiteLayout>
      <PageTitle titre={data?.titre || "Faire un don"} sousTitre="Justice - Unité - Service" />
      <section className="mx-auto max-w-3xl space-y-6 px-5 py-12">
        {isPending ? <p>Chargement…</p> : !data?.actif ? (
          <p className="rounded-lg border border-border bg-card p-6">Les dons ne sont pas ouverts pour le moment. Merci de votre intérêt.</p>
        ) : <>
          <p className="rounded-lg border-l-4 border-primary bg-card p-4 font-semibold">Vos dons soutiennent directement le Groupe Scout ADEEL : activités, formation des jeunes et matériel scout.</p>
          {data.message && <p className="whitespace-pre-line text-lg">{data.message}</p>}
          {data.coordonnees && <div className="rounded-lg border border-border bg-card p-6"><h2 className="mb-3 font-display text-xl font-bold text-primary">Comment donner</h2><p className="whitespace-pre-line">{data.coordonnees}</p></div>}
          {wa && <Button asChild size="lg"><a href={wa} target="_blank" rel="noopener noreferrer">Discuter sur WhatsApp</a></Button>}
        </>}
      </section>
    </SiteLayout>
  );
}
