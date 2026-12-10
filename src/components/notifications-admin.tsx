// Importer les outils de cache utilisés après chaque opération d’administration.
import { useQuery, useQueryClient } from '@tanstack/react-query';
// Importer l’appel sécurisé des fonctions serveur.
import { useServerFn } from '@tanstack/react-start';
// Importer l’état local du formulaire et de l’onglet affiché.
import { useState } from 'react';
// Importer les messages de confirmation non bloquants.
import { toast } from 'sonner';
// Importer les icônes des actions de gestion.
import { BellPlus, Pencil, Archive, RotateCcw, Trash2 } from 'lucide-react';
// Importer les composants graphiques partagés du projet.
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// Importer les rôles officiels et leurs libellés français.
import { ACCOUNT_ROLES, ROLE_LABELS, type AccountRole } from '@/lib/admin-access';
// Importer les opérations serveur réservées aux administrateurs.
import { adminArchiveNotification, adminCreateNotification, adminListNotifications, adminPurgeNotification, adminRestoreNotification, adminUpdateNotification } from '@/lib/notifications.functions';
// Importer les types et le formulaire vide partagés avec la validation serveur.
import { formaterDateNotification, notificationVide, type NotificationAdmin, type NotificationFormValues, type PrioriteNotification } from '@/lib/notifications';
// Réutiliser le délai de corbeille déjà appliqué aux autres contenus administrables.
import { joursRestants } from '@/lib/corbeille';
// Séparer les réglages des événements automatiques des annonces manuelles.
import { NotificationRulesForm } from '@/components/notification-rules-form';

// Décrire le ciblage sans afficher les identifiants des destinataires individuels.
function decrireCiblage(notification: NotificationAdmin): string {
  // Indiquer clairement une diffusion générale.
  if (notification.tous) return 'Tous les membres';
  // Transformer les rôles techniques en libellés compréhensibles.
  const cibles: string[] = notification.roles_cibles.map(role => ROLE_LABELS[role]);
  // Ajouter une mention générique pour les alertes SSI individuelles.
  if (notification.ciblage_individuel) cibles.push('Destinataires autorisés de cet événement');
  // Fournir un texte de secours pour les anciennes notifications individuelles.
  return cibles.join(', ') || 'Destinataires individuels habilités';
}

// Fournir le formulaire et la corbeille de gestion des notifications internes.
export function NotificationsAdmin() {
  // Préparer les fonctions serveur appelées par les formulaires et boutons.
  const charger = useServerFn(adminListNotifications);
  const creer = useServerFn(adminCreateNotification);
  const modifier = useServerFn(adminUpdateNotification);
  const archiver = useServerFn(adminArchiveNotification);
  const restaurer = useServerFn(adminRestoreNotification);
  const purger = useServerFn(adminPurgeNotification);
  // Accéder au cache pour synchroniser l’administration, la cloche et les pages personnelles.
  const client = useQueryClient();
  // Charger la liste uniquement lorsque la page réservée à l’administrateur est affichée.
  const notifications = useQuery({ queryKey: ['notifications-admin'], queryFn: () => charger(), retry: false });
  // Conserver les valeurs du formulaire de création ou de modification.
  const [formulaire, setFormulaire] = useState<NotificationFormValues>(notificationVide());
  // Retenir l’identifiant de la notification en cours de modification, ou aucun pour une création.
  const [editionId, setEditionId] = useState<string | null>(null);
  // Choisir entre les notifications actives et la corbeille.
  const [onglet, setOnglet] = useState<'actives' | 'corbeille'>('actives');
  // Empêcher les doubles envois pendant une écriture PostgreSQL.
  const [occupation, setOccupation] = useState(false);

  // Actualiser les deux listes après une opération d’administration réussie.
  async function actualiser() {
    // Invalider en parallèle la liste de gestion et les cloches personnelles.
    await Promise.all([
      client.invalidateQueries({ queryKey: ['notifications-admin'] }),
      client.invalidateQueries({ queryKey: ['notifications-mes'] }),
    ]);
  }

  // Ajouter ou retirer un rôle du ciblage sans dupliquer les valeurs.
  function changerRole(role: AccountRole, selectionne: boolean) {
    // Construire un nouveau tableau pour que React détecte correctement le changement.
    setFormulaire(valeur => ({ ...valeur, roles_cibles: selectionne ? [...new Set([...valeur.roles_cibles, role])] : valeur.roles_cibles.filter(roleCible => roleCible !== role) }));
  }

  // Charger une notification existante dans le formulaire de modification.
  function commencerEdition(notification: NotificationAdmin) {
    // Recopier uniquement les champs modifiables depuis la notification choisie.
    setFormulaire({ titre: notification.titre, message: notification.message, categorie: notification.categorie, priorite: notification.priorite, lien: notification.lien ?? '', tous: notification.tous, roles_cibles: notification.roles_cibles });
    // Mémoriser l’identifiant pour choisir la fonction de mise à jour lors de l’envoi.
    setEditionId(notification.id);
    // Ramener le formulaire dans la zone visible sans modifier la route.
    document.getElementById('notification-formulaire')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Réinitialiser complètement le formulaire après une création ou une annulation.
  function annulerEdition() {
    // Recréer un objet neuf et un tableau de rôles neuf.
    setFormulaire(notificationVide());
    // Revenir au mode création.
    setEditionId(null);
  }

  // Enregistrer une création ou une modification avec les mêmes validations.
  async function enregistrer(evenement: React.FormEvent) {
    // Empêcher le rechargement classique de la page.
    evenement.preventDefault();
    // Verrouiller les actions pendant l’écriture.
    setOccupation(true);
    try {
      // Choisir l’opération correspondant au mode du formulaire.
      if (editionId) {
        // Envoyer l’identifiant et les champs validés à la fonction de modification.
        await modifier({ data: { ...formulaire, id: editionId } });
        // Confirmer la modification à l’administrateur.
        toast.success('Notification modifiée.');
      } else {
        // Envoyer les champs validés à la fonction de création.
        await creer({ data: formulaire });
        // Confirmer la création à l’administrateur.
        toast.success('Notification créée.');
      }
      // Réinitialiser le formulaire après succès.
      annulerEdition();
      // Recharger les données visibles.
      await actualiser();
    } catch (erreur) {
      // Afficher le message sécurisé retourné par la fonction serveur.
      toast.error(erreur instanceof Error ? erreur.message : 'Enregistrement impossible.');
    } finally {
      // Déverrouiller les actions dans tous les cas.
      setOccupation(false);
    }
  }

  // Archiver une notification active après confirmation explicite.
  async function mettreALaCorbeille(id: string) {
    // Expliquer que la suppression ne sera pas immédiate.
    if (!window.confirm('Placer cette notification dans la corbeille pendant 30 jours ?')) return;
    // Verrouiller les boutons pendant l’opération.
    setOccupation(true);
    try {
      // Demander l’archivage à la fonction protégée.
      await archiver({ data: { id } });
      // Confirmer la mise à la corbeille.
      toast.success('Notification placée dans la corbeille.');
      // Actualiser les listes.
      await actualiser();
    } catch (erreur) {
      // Présenter une erreur compréhensible.
      toast.error(erreur instanceof Error ? erreur.message : 'Archivage impossible.');
    } finally {
      // Réactiver les boutons.
      setOccupation(false);
    }
  }

  // Restaurer une notification et ses lectures existantes.
  async function restaurerNotification(id: string) {
    // Verrouiller les boutons pendant la restauration.
    setOccupation(true);
    try {
      // Demander la restauration à la fonction protégée.
      await restaurer({ data: { id } });
      // Confirmer le retour dans les cloches concernées.
      toast.success('Notification restaurée.');
      // Actualiser les listes.
      await actualiser();
    } catch (erreur) {
      // Présenter une erreur compréhensible.
      toast.error(erreur instanceof Error ? erreur.message : 'Restauration impossible.');
    } finally {
      // Réactiver les boutons.
      setOccupation(false);
    }
  }

  // Supprimer définitivement uniquement après le délai contrôlé aussi par PostgreSQL.
  async function supprimerDefinitivement(id: string) {
    // Rappeler le caractère irréversible avant toute tentative.
    if (!window.confirm('Supprimer définitivement cette notification ? Cette action est irréversible.')) return;
    // Verrouiller les boutons pendant la suppression.
    setOccupation(true);
    try {
      // La base refusera la suppression si les trente jours ne sont pas écoulés.
      await purger({ data: { id } });
      // Confirmer la suppression.
      toast.success('Notification supprimée définitivement.');
      // Actualiser la corbeille.
      await actualiser();
    } catch (erreur) {
      // Afficher notamment le délai restant si la suppression est prématurée.
      toast.error(erreur instanceof Error ? erreur.message : 'Suppression impossible.');
    } finally {
      // Réactiver les boutons.
      setOccupation(false);
    }
  }

  // Sélectionner les éléments correspondant à l’onglet actif.
  const liste = (notifications.data ?? []).filter(notification => onglet === 'actives' ? notification.deleted_at === null : notification.deleted_at !== null);

  // Rendre l’interface complète de création, modification, archivage et restauration.
  return <section className="mt-10 border-t border-border pt-8" aria-labelledby="notifications-admin-titre">
    <div className="mb-6">
      <h2 id="notifications-admin-titre" className="font-display text-2xl font-bold text-primary">Administration des notifications</h2>
      <p className="mt-1 text-sm text-muted-foreground">Rédigez une annonce pour tous les membres ou pour des rôles précis.</p>
    </div>
    <form id="notification-formulaire" onSubmit={enregistrer} className="grid gap-4 border-y border-border py-5 md:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="notification-titre">Titre</Label>
        <Input id="notification-titre" required maxLength={160} value={formulaire.titre} onChange={evenement => setFormulaire({ ...formulaire, titre: evenement.target.value })} placeholder="Ex. Réunion de la Maîtrise" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="notification-categorie">Rubrique</Label>
        <Input id="notification-categorie" required maxLength={60} value={formulaire.categorie} onChange={evenement => setFormulaire({ ...formulaire, categorie: evenement.target.value })} placeholder="Ex. Gouvernance" />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="notification-message">Message</Label>
        <Textarea id="notification-message" required maxLength={2000} rows={4} value={formulaire.message} onChange={evenement => setFormulaire({ ...formulaire, message: evenement.target.value })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="notification-lien">Lien interne (facultatif)</Label>
        <Input id="notification-lien" maxLength={300} value={formulaire.lien} onChange={evenement => setFormulaire({ ...formulaire, lien: evenement.target.value })} placeholder="/tableau-de-bord" />
      </div>
      <div className="space-y-2">
        <Label>Priorité</Label>
        <Select value={formulaire.priorite} onValueChange={valeur => setFormulaire({ ...formulaire, priorite: valeur as PrioriteNotification })}>
          <SelectTrigger aria-label="Priorité"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="normale">Normale</SelectItem><SelectItem value="importante">Importante</SelectItem></SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-3 md:col-span-2">
        <Switch id="notification-tous" checked={formulaire.tous} onCheckedChange={tous => setFormulaire({ ...formulaire, tous })} />
        <Label htmlFor="notification-tous">Envoyer à tous les membres disposant d’un compte</Label>
      </div>
      {!formulaire.tous && <fieldset className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-2 md:col-span-2 lg:grid-cols-3">
        <legend className="px-1 text-sm font-semibold">Rôles destinataires</legend>
        {ACCOUNT_ROLES.map(role => <label key={role} className="flex items-center gap-2 text-sm">
          <Checkbox checked={formulaire.roles_cibles.includes(role)} onCheckedChange={valeur => changerRole(role, valeur === true)} />
          <span>{ROLE_LABELS[role]}</span>
        </label>)}
        {formulaire.roles_cibles.length === 0 && <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-3">Choisissez au moins un rôle avant l’enregistrement.</p>}
      </fieldset>}
      <div className="flex flex-wrap gap-2 md:col-span-2">
        <Button type="submit" disabled={occupation || (!formulaire.tous && formulaire.roles_cibles.length === 0)}><BellPlus />{editionId ? 'Enregistrer les modifications' : 'Créer la notification'}</Button>
        {editionId && <Button type="button" variant="outline" disabled={occupation} onClick={annulerEdition}>Annuler la modification</Button>}
      </div>
    </form>

    <NotificationRulesForm />

    <div className="mt-8 flex flex-wrap items-center gap-2">
      <Button variant={onglet === 'actives' ? 'default' : 'outline'} onClick={() => setOnglet('actives')}>Notifications actives</Button>
      <Button variant={onglet === 'corbeille' ? 'default' : 'outline'} onClick={() => setOnglet('corbeille')}>Corbeille</Button>
    </div>
    {notifications.isPending ? <p className="mt-5 text-muted-foreground">Chargement de l’administration…</p> : notifications.error ? <p role="alert" className="mt-5 text-destructive">Administration des notifications indisponible.</p> : <div className="mt-5 divide-y divide-border">
      {liste.map(notification => {
        // Calculer le délai restant uniquement pour une notification présente dans la corbeille.
        const jours = notification.deleted_at ? joursRestants(notification.deleted_at) : 0;
        // Afficher une carte administrable par notification.
        return <article key={notification.id} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-lg font-bold">{notification.titre}</h3>
                {notification.priorite === 'importante' && <Badge variant="secondary">Importante</Badge>}
                <Badge variant="outline">{notification.categorie}</Badge>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm">{notification.message}</p>
              <p className="mt-2 text-xs text-muted-foreground">{formaterDateNotification(notification.created_at)} · {decrireCiblage(notification)}</p>
              {notification.lien && <p className="mt-1 break-all text-xs text-muted-foreground">Lien : {notification.lien}</p>}
              {notification.deleted_at && <p className="mt-2 text-xs text-muted-foreground">{jours > 0 ? `Suppression définitive possible dans ${jours} jour${jours > 1 ? 's' : ''}.` : 'Suppression définitive désormais possible.'}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {!notification.deleted_at ? <>
                <Button size="sm" variant="outline" disabled={occupation || notification.ciblage_individuel} title={notification.ciblage_individuel ? 'Modifiez le texte des prochaines alertes dans les réglages automatiques.' : 'Modifier la notification'} onClick={() => commencerEdition(notification)}><Pencil />Modifier</Button>
                <Button size="sm" variant="ghost" disabled={occupation} onClick={() => mettreALaCorbeille(notification.id)}><Archive />Corbeille</Button>
              </> : <>
                <Button size="sm" variant="outline" disabled={occupation} onClick={() => restaurerNotification(notification.id)}><RotateCcw />Restaurer</Button>
                <Button size="sm" variant="destructive" disabled={occupation || jours > 0} onClick={() => supprimerDefinitivement(notification.id)}><Trash2 />Supprimer</Button>
              </>}
            </div>
          </div>
        </article>;
      })}
      {liste.length === 0 && <p className="p-6 text-sm text-muted-foreground">{onglet === 'actives' ? 'Aucune notification active.' : 'La corbeille est vide.'}</p>}
    </div>}
  </section>;
}
