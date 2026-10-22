import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo-adeel.jpeg.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search["redirect"] === "string" ? (search["redirect"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Connexion — Groupe Scout ADEEL" },
      { name: "description", content: "Espace membres du Groupe Scout ADEEL : connexion sécurisée sur invitation." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Connexion — Groupe Scout ADEEL" },
      { property: "og:description", content: "Accès sécurisé aux comptes du Groupe Scout ADEEL." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { redirect: redirectTo } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRecovery() {
    if (!email) { toast.error("Indiquez votre adresse e-mail."); return; }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setLoading(false);
    if (error) toast.error("Envoi impossible. Réessayez plus tard.");
    else toast.success("Si ce compte existe, un lien vous sera envoyé par e-mail.");
  }

  async function handleConnexion(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error("Connexion impossible : " + error.message);
      return;
    }
    navigate({ to: redirectTo?.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : "/tableau-de-bord" });
  }

  return (
    <div className="flex min-h-screen flex-col bg-muted">
      <header className="border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center px-5 py-3">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo.url} alt="Logo du Groupe Scout ADEEL" className="h-10 w-10 rounded-full object-contain" />
            <span className="font-display text-lg font-bold text-primary">Groupe Scout ADEEL</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
          <h1 className="font-display text-2xl font-bold text-primary">Connexion</h1>
          <form className="mt-6 space-y-4" onSubmit={handleConnexion}>
            <div className="space-y-1.5">
              <Label htmlFor="email">Adresse e-mail</Label>
              <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Mot de passe</Label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>{loading ? "Veuillez patienter…" : "Se connecter"}</Button>
            <Button type="button" variant="link" className="w-full" disabled={loading} onClick={handleRecovery}>Mot de passe oublié ?</Button>
          </form>
        </div>
      </main>
    </div>
  );
}
