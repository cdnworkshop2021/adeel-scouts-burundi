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
      { name: "description", content: "Espace membres du Groupe Scout ADEEL : connexion et création de compte." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { redirect: redirectTo } = Route.useSearch();
  const [mode, setMode] = useState<"connexion" | "inscription">("connexion");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmationEnvoyee, setConfirmationEnvoyee] = useState(false);

  async function handleConnexion(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error("Connexion impossible : " + error.message);
      return;
    }
    navigate({ to: redirectTo ?? "/tableau-de-bord" });
  }

  async function handleInscription(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nom, prenom },
        emailRedirectTo: window.location.origin,
      },
    });
    setLoading(false);
    if (error) {
      toast.error("Inscription impossible : " + error.message);
      return;
    }
    setConfirmationEnvoyee(true);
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
          {confirmationEnvoyee ? (
            <div className="text-center">
              <h1 className="font-display text-2xl font-bold text-primary">Vérifiez votre boîte mail</h1>
              <p className="mt-3 text-sm text-muted-foreground">
                Un e-mail de confirmation vient d'être envoyé à <strong>{email}</strong>. Cliquez sur le lien qu'il
                contient pour activer votre compte, puis connectez-vous.
              </p>
              <Button className="mt-6 w-full" onClick={() => setConfirmationEnvoyee(false)}>
                Retour à la connexion
              </Button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold text-primary">
                {mode === "connexion" ? "Espace membres" : "Créer un compte"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === "connexion"
                  ? "Connectez-vous pour accéder à votre espace."
                  : "Réservé aux membres et responsables du groupe."}
              </p>

              <form
                className="mt-6 space-y-4"
                onSubmit={mode === "connexion" ? handleConnexion : handleInscription}
              >
                {mode === "inscription" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="prenom">Prénom</Label>
                      <Input
                        id="prenom"
                        value={prenom}
                        onChange={(e) => setPrenom(e.target.value)}
                        required
                        autoComplete="given-name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="nom">Nom</Label>
                      <Input
                        id="nom"
                        value={nom}
                        onChange={(e) => setNom(e.target.value)}
                        required
                        autoComplete="family-name"
                      />
                    </div>
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="email">Adresse e-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Mot de passe</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete={mode === "connexion" ? "current-password" : "new-password"}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading
                    ? "Veuillez patienter…"
                    : mode === "connexion"
                      ? "Se connecter"
                      : "S'inscrire"}
                </Button>
              </form>

              <p className="mt-5 text-center text-sm text-muted-foreground">
                {mode === "connexion" ? "Pas encore de compte ?" : "Déjà un compte ?"}{" "}
                <button
                  type="button"
                  className="font-semibold text-secondary underline"
                  onClick={() => setMode(mode === "connexion" ? "inscription" : "connexion")}
                >
                  {mode === "connexion" ? "Créer un compte" : "Se connecter"}
                </button>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
