import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/reset-password')({
  head: () => ({ meta: [
    { title: 'Définir le mot de passe — Groupe Scout ADEEL' },
    { name: 'description', content: 'Activation privée et récupération de votre compte ADEEL.' },
    { property: 'og:title', content: 'Mot de passe — Groupe Scout ADEEL' },
    { property: 'og:description', content: 'Définissez votre mot de passe en toute sécurité.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
    { name: 'robots', content: 'noindex' },
  ] }), component: PasswordPage,
});

function PasswordPage() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('Vérification du lien…');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const type = new URLSearchParams(window.location.hash.slice(1)).get('type');
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!active) return;
      // Auth may already have consumed and cleared the invitation/recovery hash.
      // getUser validates the resulting session; Auth enforces password-change rules.
      if (data.user && (type === 'recovery' || type === 'invite' || !type)) { setReady(true); setMessage(''); }
      else setMessage('Ce lien est invalide ou expiré. Demandez un nouveau lien depuis la connexion.');
    })();
    return () => { active = false; };
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmation) { setMessage('Les mots de passe ne correspondent pas.'); return; }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) { setMessage('Modification impossible. Vérifiez votre mot de passe ou demandez un nouveau lien.'); return; }
    setDone(true); setReady(false); setMessage('Votre mot de passe a été enregistré.');
  }
  return <main className="flex min-h-screen items-center justify-center bg-muted px-4">
    <section className="w-full max-w-md rounded-lg border border-border bg-card p-8">
      <h1 className="font-display text-2xl font-bold text-primary">Définir mon mot de passe</h1>
      {message && <p role="status" className="mt-4 text-sm">{message}</p>}
      {ready && <form onSubmit={submit} className="mt-6 space-y-4">
        <Label htmlFor="new-password">Nouveau mot de passe</Label>
        <Input id="new-password" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e => setPassword(e.target.value)} />
        <Label htmlFor="confirm-password">Confirmer le mot de passe</Label>
        <Input id="confirm-password" type="password" autoComplete="new-password" minLength={12} required value={confirmation} onChange={e => setConfirmation(e.target.value)} />
        <Button className="w-full" disabled={loading}>{loading ? 'Enregistrement…' : 'Enregistrer'}</Button>
      </form>}
      <Button asChild variant="link" className="mt-4"><Link to={done ? '/tableau-de-bord' : '/auth'}>{done ? 'Ouvrir mon espace' : 'Retour à la connexion'}</Link></Button>
    </section>
  </main>;
}