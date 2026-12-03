import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import logo from "@/assets/logo-adeel.jpeg.asset.json";
import { useDonsConfig } from "@/lib/dons";
import { useQuery } from '@tanstack/react-query';
import { siteSettingsOptions } from '@/lib/site-settings-query';

const liens = [
  { to: "/", label: "Accueil" },
  { to: "/a-propos", label: "À propos" },
  { to: "/historique", label: "Historique" },
  { to: "/actualites", label: "Actualités" },
  { to: "/galerie", label: "Galerie" },
  { to: "/social", label: "Social ADEEL" },
] as const;

export function SiteLayout({ children }: { children: ReactNode }) {
  const dons = useDonsConfig();
  const settings = useQuery(siteSettingsOptions);
  const contacts = settings.data;
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo.url} alt="Logo du Groupe Scout ADEEL" className="h-12 w-12 rounded-full object-contain" />
            <span className="font-display text-lg font-bold text-primary">Groupe Scout ADEEL</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold">
            {liens.map((l) => (
              <Link key={l.to} to={l.to} activeOptions={{ exact: true }}
                className="hover:text-primary" activeProps={{ className: "text-primary underline underline-offset-8 decoration-2 decoration-accent" }}>
                {l.label}
              </Link>
            ))}
            {dons.data?.actif && (
              <Link to="/faire-un-don" className="rounded-full bg-accent px-4 py-2 text-accent-foreground shadow-sm hover:opacity-90">Faire un don</Link>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Groupe Scout ADEEL · Justice - Unité - Service ·{" "}
        {contacts?.email && <a href={`mailto:${contacts.email}`} className="break-all text-secondary underline">{contacts.email}</a>}
        {contacts?.telephone && <> · <a href={`tel:${contacts.telephone.replace(/[^+\d]/g, '')}`} className="text-secondary underline">{contacts.telephone}</a></>}
        {contacts?.whatsapp && <> · <a href={`https://wa.me/${contacts.whatsapp.replace(/\D/g, '')}`} className="text-secondary underline">WhatsApp</a></>}
        {contacts?.adresse && <p className="mt-2 whitespace-pre-line px-5">{contacts.adresse}</p>}
        {" · "}
        <Link to="/auth" search={{ redirect: undefined }} className="opacity-70 hover:opacity-100">Espace Membres</Link>
      </footer>
    </div>
  );
}

export function PageTitle({ titre, sousTitre }: { titre: string; sousTitre?: string }) {
  return (
    <section className="bg-primary text-primary-foreground">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <h1 className="font-display text-4xl font-extrabold md:text-5xl">{titre}</h1>
        {sousTitre && <p className="mt-3 max-w-2xl text-lg opacity-90">{sousTitre}</p>}
      </div>
    </section>
  );
}
