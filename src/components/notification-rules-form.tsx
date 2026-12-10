// Utiliser les mêmes contrôles et fonctions serveur que les autres réglages privés.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Save, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ACCOUNT_ROLES, ROLE_LABELS } from '@/lib/admin-access';
import { adminListNotificationRules, adminSaveNotificationRule } from '@/lib/notifications.functions';
import type { NotificationRegle } from '@/lib/notifications';

// Afficher un formulaire indépendant par événement, sans mélanger ses destinataires.
function RegleForm({ regle }: { regle: NotificationRegle }) {
  // Copier les valeurs chargées depuis PostgreSQL pour préparer la modification locale.
  const [valeurs, setValeurs] = useState(regle);
  const [occupe, setOccupe] = useState(false);
  const enregistrer = useServerFn(adminSaveNotificationRule);
  const client = useQueryClient();
  // N’autoriser que les rôles qui disposent déjà de l’accès financier.
  const rolesFinanciers = ACCOUNT_ROLES.filter(role => ['admin', 'chef_groupe', 'maitre', 'cde', 'tresorier'].includes(role));
  // Enregistrer les réglages et afficher le résultat réel de l’écriture.
  async function soumettre(evenement: React.FormEvent) {
    evenement.preventDefault();
    setOccupe(true);
    try {
      await enregistrer({ data: valeurs });
      await client.invalidateQueries({ queryKey: ['notifications-regles'] });
      toast.success('Réglages des alertes enregistrés.');
    } catch (erreur) {
      toast.error(erreur instanceof Error ? erreur.message : 'Enregistrement impossible.');
    } finally {
      setOccupe(false);
    }
  }
  // Présenter les réglages dans une bande non imbriquée dans une autre carte.
  return <form onSubmit={soumettre} className="grid gap-4 border-b border-border py-6 sm:grid-cols-2">
    <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
      <h3 className="font-display text-lg font-bold">{regle.libelle}</h3>
      <div className="flex items-center gap-2"><Switch id={`alerte-${regle.code}`} checked={valeurs.actif} onCheckedChange={actif => setValeurs({ ...valeurs, actif })} /><Label htmlFor={`alerte-${regle.code}`}>{valeurs.actif ? 'Activée' : 'Désactivée'}</Label></div>
    </div>
    <div className="space-y-2"><Label htmlFor={`alerte-titre-${regle.code}`}>Titre de l’alerte</Label><Input id={`alerte-titre-${regle.code}`} value={valeurs.titre} required maxLength={160} onChange={e => setValeurs({ ...valeurs, titre: e.target.value })} /></div>
    <div className="space-y-2"><Label>Priorité de l’alerte</Label><Select value={valeurs.priorite} onValueChange={priorite => { if (priorite === 'normale' || priorite === 'importante') setValeurs({ ...valeurs, priorite }); }}><SelectTrigger aria-label={`Priorité ${regle.libelle}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="normale">Normale</SelectItem><SelectItem value="importante">Importante</SelectItem></SelectContent></Select></div>
    <div className="space-y-2 sm:col-span-2"><Label htmlFor={`alerte-message-${regle.code}`}>Message de l’alerte</Label><Textarea id={`alerte-message-${regle.code}`} value={valeurs.message} required maxLength={2000} onChange={e => setValeurs({ ...valeurs, message: e.target.value })} /></div>
    {regle.code === 'depense' ? <fieldset className="flex flex-wrap gap-4 sm:col-span-2"><legend className="mb-2 text-sm font-semibold">Destinataires financiers</legend>{rolesFinanciers.map(role => <label key={role} className="flex items-center gap-2 text-sm"><Checkbox checked={valeurs.roles_cibles.includes(role)} onCheckedChange={checked => setValeurs(v => ({ ...v, roles_cibles: checked === true ? [...new Set([...v.roles_cibles, role])] : v.roles_cibles.filter(r => r !== role) }))} />{ROLE_LABELS[role]}</label>)}</fieldset> : <p className="text-sm text-muted-foreground sm:col-span-2">{regle.code === 'ssi' ? 'Destinataires : Chef de Groupe, CDE et Maîtrise actuellement habilitée au SSI.' : regle.code === 'activite' ? 'Destinataires : responsables ayant accès à l’unité concernée.' : 'Destinataires : compte concerné et administrateurs.'}</p>}
    <div className="sm:col-span-2"><Button type="submit" variant="outline" disabled={occupe}><Save />Enregistrer {regle.libelle}</Button></div>
  </form>;
}

// Charger les réglages depuis le serveur uniquement lorsque l’administrateur ouvre cette section.
export function NotificationRulesForm() {
  const charger = useServerFn(adminListNotificationRules);
  const regles = useQuery({ queryKey: ['notifications-regles'], queryFn: () => charger(), retry: false });
  // Distinguer chargement, erreur et formulaire utilisable.
  return <section className="mt-8" aria-labelledby="regles-alertes-titre">
    <h2 id="regles-alertes-titre" className="flex items-center gap-2 font-display text-xl font-bold text-secondary"><SlidersHorizontal />Alertes automatiques</h2>
    {regles.isPending ? <p className="py-4">Chargement des réglages…</p> : regles.error ? <div className="py-4"><p role="alert">Réglages indisponibles.</p><Button variant="outline" onClick={() => regles.refetch()}>Réessayer</Button></div> : regles.data.map(regle => <RegleForm key={`${regle.code}-${JSON.stringify(regle)}`} regle={regle} />)}
  </section>;
}