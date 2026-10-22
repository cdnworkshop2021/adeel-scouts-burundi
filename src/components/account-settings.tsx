import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export function AccountSettings({ initialName, initialEmail }: { initialName: string; initialEmail: string }) {
  const [nom, setNom] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new Error('Veuillez vous reconnecter.');
      const update = await supabase.from('profiles').update({ nom: nom.trim(), prenom: '', updated_at: new Date().toISOString() }).eq('id', data.user.id).select('id');
      if (update.error || !update.data?.length) throw new Error('Modification du nom impossible.');
      if (email.trim() !== initialEmail) {
        const result = await supabase.auth.updateUser({ email: email.trim() });
        if (result.error) throw new Error('Nom enregistré, mais changement d’adresse impossible.');
        toast.success('Nom enregistré. Confirmez le changement d’adresse avec les e-mails reçus.');
      } else toast.success('Profil enregistré.');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Modification impossible.'); }
    finally { setBusy(false); }
  }
  return <section className="mt-10 border-t border-border pt-8"><h2 className="font-display text-xl font-bold text-primary">Mon compte</h2>
    <form onSubmit={submit} className="mt-4 grid items-end gap-4 md:grid-cols-3">
      <div className="space-y-2"><Label htmlFor="profile-name">Nom affiché</Label><Input id="profile-name" value={nom} onChange={e => setNom(e.target.value)} maxLength={100} required /></div>
      <div className="space-y-2"><Label htmlFor="profile-email">Adresse e-mail</Label><Input id="profile-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
      <Button type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer mon compte'}</Button>
    </form>
  </section>;
}