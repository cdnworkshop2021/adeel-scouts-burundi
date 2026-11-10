import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from '@tanstack/react-start';
import { getSSIAccess } from '@/lib/ssi.functions';
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo-adeel.jpeg.asset.json";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AccountSettings } from '@/components/account-settings';
import { Suspense } from 'react';
import { UnitDashboard } from '@/components/unit-dashboard';

export const Route = createFileRoute("/_authenticated/tableau-de-bord")({
  head: () => ({
    meta: [
      { title: "Tableau de bord — Groupe Scout ADEEL" },
      { name: 'description', content: 'Votre espace privé au Groupe Scout ADEEL.' },
      { property: 'og:title', content: 'Mon espace — Groupe Scout ADEEL' },
      { property: 'og:description', content: 'Espace privé des responsables et membres ADEEL.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TableauDeBord,
});

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrateur",
  chef_groupe: "Chef de Groupe",
  maitre: "Maîtrise",
  cde: "Conseil des Dirigeants (CDE)",
  tresorier: "Trésorier",
  responsable_unite: "Responsable d'unité",
  soins: "Responsable des soins",
};

function TableauDeBord() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [profil, setProfil] = useState<{ nom: string; prenom: string } | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const accessSSI = useServerFn(getSSIAccess);
  const ssi = useQuery({ queryKey: ['ssi-access'], queryFn: () => accessSSI(), retry: false });

  useEffect(() => {
    let actif = true;
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user || !actif) return;
      setEmail(user.email ?? "");
      const [{ data: profilData }, { data: rolesData }] = await Promise.all([
        supabase.from("profiles").select("nom, prenom").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      if (!actif) return;
      if (profilData) setProfil(profilData);
      setRoles((rolesData ?? []).map((r) => r.role));
    })();
    return () => {
      actif = false;
    };
  }, []);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", search: { redirect: undefined }, replace: true });
  }

  const nomComplet = profil ? `${profil.prenom} ${profil.nom}`.trim() : "";

  return (
    <div className="flex min-h-screen flex-col bg-muted">
      <header className="border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo.url} alt="Logo du Groupe Scout ADEEL" className="h-10 w-10 rounded-full object-contain" />
            <span className="font-display text-lg font-bold text-primary">Groupe Scout ADEEL</span>
          </Link>
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            Se déconnecter
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
        <h1 className="font-display text-3xl font-bold text-primary">
          Bonjour{nomComplet ? ` ${nomComplet}` : ""}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{email}</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {roles.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucun rôle attribué pour le moment — l'administrateur activera vos accès.
            </p>
          ) : (
            roles.map((r) => (
              <Badge key={r} variant="secondary">
                {ROLE_LABELS[r] ?? r}
              </Badge>
            ))
          )}
        </div>

        {roles.includes('admin') && <Button className="mt-8" asChild><Link to="/administration">Gérer les comptes et les rôles</Link></Button>}
        {(roles.includes('admin') || roles.includes('chef_groupe')) && <Button className="mt-8 ml-3" variant="outline" asChild><Link to="/contenus">Gérer les contenus du site</Link></Button>}
        {roles.some(r => ['admin','chef_groupe','maitre','cde','tresorier'].includes(r)) && <Button className="mt-8 ml-3" variant="outline" asChild><Link to="/tresorerie">Trésorerie</Link></Button>}
        {ssi.data === true && <Button className="mt-8 ml-3" variant="outline" asChild><Link to="/ssi">SSI - ADEEL</Link></Button>}
        <Suspense fallback={<p className="mt-8">Chargement des unités…</p>}><UnitDashboard compact /></Suspense>
        {email && <AccountSettings key={nomComplet + email} initialName={nomComplet} initialEmail={email} />}

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-primary">Trésorerie</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Les dépenses avec double validation (Trésorier + CDE) seront gérées ici.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-primary">Documents</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Les espaces documents séparés (CDE, Maîtrise, Sachems) seront ajoutés ensuite.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
