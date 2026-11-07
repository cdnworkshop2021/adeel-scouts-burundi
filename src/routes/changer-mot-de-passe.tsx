import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { changeTemporaryPassword } from '@/lib/admin.functions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/changer-mot-de-passe')({
  ssr: false,
  head: () => ({ meta: [
    { title: 'Changer le mot de passe — Groupe Scout ADEEL' },
    { name: 'description', content: 'Remplacez votre mot de passe provisoire ADEEL.' },
    { property: 'og:title', content: 'Changer le mot de passe — Groupe Scout ADEEL' },
    { property: 'og:description', content: 'Première connexion à l’espace membres ADEEL.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' },
  ] }), component: ChangePage,
});

function ChangePage() {
  const navigate = useNavigate();
  const change = useServerFn(changeTemporaryPassword);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => { if (!data.user) navigate({ to: '/auth', search: { redirect: undefined } }); }); }, [navigate]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmation) { setMessage('Les mots de passe ne correspondent pas.'); return; }
    setLoading(true); setMessage('');
    try {
      await change({ data: { password } });
      await supabase.auth.refreshSession();
      navigate({ to: '/tableau-de-bord' });
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Modification impossible.'); }
    finally { setLoading(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-muted px-4">
    <section className="w-full max-w-md rounded-lg border border-border bg-card p-8">
      <h1 className="font-display text-2xl font-bold text-primary">Choisissez votre mot de passe</h1>
      <p className="mt-2 text-sm text-muted-foreground">Pour votre sécurité, remplacez le mot de passe provisoire avant d’accéder à votre espace (12 caractères minimum).</p>
      {message && <p role="alert" className="mt-4 text-sm text-destructive">{message}</p>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Label htmlFor="new-password">Nouveau mot de passe</Label>
        <Input id="new-password" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e => setPassword(e.target.value)} />
        <Label htmlFor="confirm-password">Confirmer le mot de passe</Label>
        <Input id="confirm-password" type="password" autoComplete="new-password" minLength={12} required value={confirmation} onChange={e => setConfirmation(e.target.value)} />
        <Button className="w-full" disabled={loading}>{loading ? 'Enregistrement…' : 'Enregistrer et continuer'}</Button>
      </form>
      <Button variant="link" className="mt-4" onClick={async () => { await supabase.auth.signOut(); navigate({ to: '/', replace: true }); }}>Se déconnecter</Button>
    </section>
  </main>;
}
