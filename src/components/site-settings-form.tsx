import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { Save, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import type { SiteSettings } from '@/lib/site-settings';
import { saveSiteSettings } from '@/lib/site-settings.functions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export function SiteSettingsForm({ initial }: { initial: SiteSettings }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveSiteSettings);
  const client = useQueryClient();
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await save({ data: form }); await client.invalidateQueries({ queryKey: ['site-settings'] }); toast.success('Coordonnées du site enregistrées.'); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Enregistrement impossible.'); }
    finally { setBusy(false); }
  }
  return <section className="border-b border-border py-8"><h2 className="mb-5 flex items-center gap-2 font-display text-xl font-bold"><MapPin className="size-5 text-secondary" />Coordonnées officielles</h2>
    <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2"><Label htmlFor="site-adresse">Adresse du Groupe</Label><Textarea id="site-adresse" maxLength={500} value={form.adresse} onChange={e => setForm({ ...form, adresse: e.target.value })} /></div>
      <div className="space-y-2"><Label htmlFor="site-email">E-mail de contact</Label><Input id="site-email" type="email" maxLength={254} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
      <div className="space-y-2"><Label htmlFor="site-phone">Téléphone officiel</Label><Input id="site-phone" type="tel" maxLength={40} value={form.telephone} onChange={e => setForm({ ...form, telephone: e.target.value })} /></div>
      <div className="space-y-2"><Label htmlFor="site-whatsapp">WhatsApp de contact</Label><Input id="site-whatsapp" type="tel" maxLength={40} value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} /></div>
      <div className="flex items-end"><Button type="submit" disabled={busy}><Save />{busy ? 'Enregistrement…' : 'Enregistrer les coordonnées'}</Button></div>
    </form>
  </section>;
}