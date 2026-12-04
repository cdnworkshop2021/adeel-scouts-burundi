// Utiliser l'état local pour les formulaires de configuration des cartes.
import { useState } from 'react';
// Employer les appels authentifiés du projet pour la sauvegarde.
import { useServerFn } from '@tanstack/react-start';
// Actualiser les cartes et leurs réglages après chaque sauvegarde.
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
// Afficher une confirmation lisible sans exposer les erreurs internes.
import { toast } from 'sonner';
// Réutiliser les contrôles de présentation existants.
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
// Lire les réglages protégés avec leur cache partagé.
import { branchSettingsOptions } from '@/lib/cockpit-query';
// Réutiliser le serveur qui contrôle les droits administratifs.
import { saveBranchSettings } from '@/lib/cockpit.functions';
// Réutiliser les types dérivés de la validation des réglages.
import type { z } from 'zod';
import type { branchSettingsSchema } from '@/lib/cockpit';

// Présenter les quatre réglages dans une section dédiée des paramètres.
export function BranchSettingsForm() {
  // Charger uniquement les configurations administratives autorisées.
  const { data } = useSuspenseQuery(branchSettingsOptions);
  // Garder chaque formulaire indépendant des autres réglages du site.
  return <section className="mt-10 border-t border-border pt-8">
    {/* Les noms et responsables des cartes se gèrent ici, sans modification du code. */}
    <h2 className="font-display text-xl font-bold">Branches du Groupe</h2>
    {/* Les quatre branches existantes restent fixes ; seules leurs informations sont éditées. */}
    <div className="mt-5 grid gap-6 md:grid-cols-2">{data.map(row => <BranchForm key={row.unit_code} initial={row} />)}</div>
  </section>;
}

// Modifier une configuration sans lui attribuer de permissions supplémentaires.
function BranchForm({ initial }: { initial: z.infer<typeof branchSettingsSchema> }) {
  // Conserver la saisie indépendante de chaque branche.
  const [form, setForm] = useState(initial);
  // Prévenir les doubles sauvegardes pendant l'enregistrement.
  const [busy, setBusy] = useState(false);
  // Employer la fonction serveur protégée pour mettre à jour la configuration.
  const save = useServerFn(saveBranchSettings);
  // Mettre à jour les écrans qui consomment ces noms de branches.
  const client = useQueryClient();
  // Valider le formulaire dans le serveur et dans les politiques PostgreSQL.
  async function submit(event: React.FormEvent) {
    // Empêcher le rechargement complet de la page.
    event.preventDefault();
    // Désactiver le bouton tant que la sauvegarde n'est pas achevée.
    setBusy(true);
    // Confirmer la sauvegarde ou afficher un message de refus compréhensible.
    try {
      // Les réglages ne contiennent aucun rôle ni affectation d'utilisateur.
      await save({ data: form });
      // Actualiser les paramètres, le cockpit et les registres des branches.
      await Promise.all(['branch-settings', 'cockpit', 'unit-dashboard'].map(key => client.invalidateQueries({ queryKey: [key] })));
      // Confirmer l'enregistrement dans l'interface.
      toast.success('Branche enregistrée.');
    } catch {
      // Ne jamais afficher de détails internes de la base.
      toast.error('Enregistrement de la branche impossible.');
    } finally {
      // Rendre le formulaire disponible après succès ou échec.
      setBusy(false);
    }
  }
  // Afficher les quatre champs administrables de la carte de branche.
  return <form onSubmit={submit} className="space-y-3 border-b border-border pb-6">
    {/* Identifier clairement la branche dont on modifie la présentation. */}
    <h3 className="font-semibold text-primary">{initial.name}</h3>
    {/* Les identifiants HTML sont propres à chaque branche pour relier les labels aux champs. */}
    {([['name', 'Nom de la branche'], ['branch', 'Appellation des membres'], ['subgroup_label', 'Nom des subdivisions'], ['leader_name', 'Responsable principal']] as const).map(([key, label]) => <div key={key} className="space-y-1">
      <Label htmlFor={`${initial.unit_code}-${key}`}>{label}</Label>
      <Input id={`${initial.unit_code}-${key}`} value={form[key]} maxLength={key === 'leader_name' ? 150 : 80} required={key !== 'leader_name'} onChange={event => setForm({ ...form, [key]: event.target.value })} />
    </div>)}
    {/* La sauvegarde n'accorde aucun droit au nom affiché du responsable. */}
    <Button type="submit" variant="outline" disabled={busy}>{busy ? 'Enregistrement…' : `Enregistrer ${initial.name}`}</Button>
  </form>;
}