// Importer la création de route privée et le lien de retour vers le tableau de bord.
import { createFileRoute, Link } from '@tanstack/react-router';
// Importer les appels serveur protégés pour les actions de lecture.
import { useServerFn } from '@tanstack/react-start';
// Importer le cache de requêtes et la liste personnelle.
import { useQuery, useQueryClient } from '@tanstack/react-query';
// Importer l’état du filtre d’affichage.
import { useState } from 'react';
// Importer les notifications visuelles de succès ou d’erreur.
import { toast } from 'sonner';
// Importer les icônes des actions de lecture.
import { Bell, Check, CheckCheck, Circle, ExternalLink } from 'lucide-react';
// Importer les composants graphiques partagés.
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
// Importer les fonctions serveur de notifications personnelles.
import { listMyNotifications, markAllNotificationsRead, markNotificationRead, markNotificationUnread } from '@/lib/notifications.functions';
// Importer les règles de comptage et de formatage partagées.
import { formaterDateNotification, nombreNotificationsNonLues } from '@/lib/notifications';
// Importer les accès réels du membre pour réserver la section d’administration.
import { privateNavigationOptions } from '@/lib/site-settings-query';
// Importer l’interface de gestion réservée aux administrateurs.
import { NotificationsAdmin } from '@/components/notifications-admin';

// Déclarer la page privée et ses métadonnées propres, exclues des moteurs de recherche.
export const Route = createFileRoute('/_authenticated/notifications')({
  head: () => ({ meta: [
    { title: 'Notifications internes — Groupe Scout ADEEL' },
    { name: 'description', content: 'Notifications internes et alertes ciblées du Groupe Scout ADEEL.' },
    { property: 'og:title', content: 'Notifications internes — Groupe Scout ADEEL' },
    { property: 'og:description', content: 'Suivi privé des notifications du Groupe Scout ADEEL.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
    { name: 'robots', content: 'noindex' },
  ] }),
  component: NotificationsPage,
});

// Afficher toutes les notifications personnelles et leurs actions de lecture.
function NotificationsPage() {
  // Préparer les fonctions serveur appelées depuis la page.
  const charger = useServerFn(listMyNotifications);
  const marquerLue = useServerFn(markNotificationRead);
  const marquerNonLue = useServerFn(markNotificationUnread);
  const marquerToutes = useServerFn(markAllNotificationsRead);
  // Accéder au cache partagé avec la cloche du menu privé.
  const client = useQueryClient();
  // Charger les accès pour afficher l’administration uniquement au rôle autorisé.
  const navigation = useQuery(privateNavigationOptions);
  // Charger la liste personnelle avec la même clé de cache que la cloche.
  const notifications = useQuery({ queryKey: ['notifications-mes'], queryFn: () => charger(), refetchInterval: 30_000, retry: false });
  // Choisir entre toutes les notifications et les seules non lues.
  const [filtre, setFiltre] = useState<'toutes' | 'non_lues'>('toutes');
  // Calculer le compteur réellement affiché sur la page.
  const nonLues = nombreNotificationsNonLues(notifications.data ?? []);
  // Appliquer le filtre sans modifier les données en base.
  const liste = (notifications.data ?? []).filter(notification => filtre === 'toutes' || notification.lu_le === null);

  // Actualiser la cloche et la page après une action de lecture.
  async function actualiser() {
    // Invalider la requête commune pour relire la date de lecture PostgreSQL.
    await client.invalidateQueries({ queryKey: ['notifications-mes'] });
  }

  // Marquer ou démarquer une notification selon son état actuel.
  async function changerLecture(id: string, actuellementLue: boolean) {
    try {
      // Appeler l’opération inverse de l’état affiché.
      if (actuellementLue) {
        // Supprimer la lecture personnelle pour remettre le message en non lu.
        await marquerNonLue({ data: { id } });
      } else {
        // Enregistrer la lecture personnelle du message.
        await marquerLue({ data: { id } });
      }
      // Synchroniser immédiatement les compteurs.
      await actualiser();
    } catch (erreur) {
      // Présenter une erreur sans exposer les détails techniques internes.
      toast.error(erreur instanceof Error ? erreur.message : 'Modification de la lecture impossible.');
    }
  }

  // Marquer toutes les notifications comme lues depuis le bouton principal.
  async function toutMarquerLu() {
    try {
      // Demander la lecture groupée au serveur.
      await marquerToutes();
      // Actualiser la cloche et la liste.
      await actualiser();
      // Confirmer l’action à l’utilisateur.
      toast.success('Toutes les notifications sont marquées comme lues.');
    } catch (erreur) {
      // Présenter une erreur compréhensible.
      toast.error(erreur instanceof Error ? erreur.message : 'Lecture groupée impossible.');
    }
  }

  // Rendre la page avec ses filtres, sa liste et l’administration conditionnelle.
  return <main className="min-h-screen bg-background">
    <div className="mx-auto max-w-5xl px-5 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-start gap-3 font-display text-3xl font-bold text-primary"><Bell className="mt-1 shrink-0" /><span>Notifications internes</span></h1>
          <p className="mt-2 text-sm text-muted-foreground">Retrouvez les annonces et alertes destinées à votre fonction.</p>
        </div>
        <Button variant="outline" asChild><Link to="/tableau-de-bord">Mon espace</Link></Button>
      </div>

      <section className="mt-8" aria-labelledby="mes-notifications-titre">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="mes-notifications-titre" className="mr-auto font-display text-xl font-bold">Mes notifications</h2>
          <Button size="sm" variant={filtre === 'toutes' ? 'default' : 'outline'} onClick={() => setFiltre('toutes')}>Toutes</Button>
          <Button size="sm" variant={filtre === 'non_lues' ? 'default' : 'outline'} onClick={() => setFiltre('non_lues')}>Non lues ({nonLues})</Button>
          <Button size="sm" variant="ghost" disabled={nonLues === 0} onClick={toutMarquerLu}><CheckCheck />Tout marquer comme lu</Button>
        </div>
        {notifications.isPending ? <p className="mt-6 text-muted-foreground">Chargement des notifications…</p> : notifications.error ? <div className="mt-6 rounded-lg border border-border bg-card p-5"><p role="alert" className="text-destructive">Notifications indisponibles.</p><Button variant="outline" size="sm" className="mt-3" onClick={() => notifications.refetch()}>Réessayer</Button></div> : <div className="mt-5 space-y-3">
          {liste.map(notification => <article key={notification.id} className={`rounded-lg border p-5 ${notification.lu_le ? 'border-border bg-card' : 'border-secondary bg-primary/5'}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 w-full sm:w-auto sm:flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {!notification.lu_le && <Circle className="size-3 fill-secondary text-secondary" aria-label="Non lue" />}
                  <h3 className="font-display text-lg font-bold">{notification.titre}</h3>
                  {notification.priorite === 'importante' && <Badge variant="secondary">Importante</Badge>}
                  <Badge variant="outline">{notification.categorie}</Badge>
                </div>
                <p className="mt-2 whitespace-pre-line break-words text-sm">{notification.message}</p>
                <p className="mt-2 text-xs text-muted-foreground">{formaterDateNotification(notification.created_at)} · {notification.lu_le ? `Lu le ${formaterDateNotification(notification.lu_le)}` : 'Non lue'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => changerLecture(notification.id, notification.lu_le !== null)}>{notification.lu_le ? <Circle /> : <Check />}{notification.lu_le ? 'Marquer non lue' : 'Marquer comme lue'}</Button>
                {notification.lien && <Button size="sm" asChild onClick={() => { if (!notification.lu_le) void changerLecture(notification.id, false); }}><a href={notification.lien}><ExternalLink />Ouvrir</a></Button>}
              </div>
            </div>
          </article>)}
          {liste.length === 0 && <div className="rounded-xl border border-dashed border-border p-8 text-center"><Bell className="mx-auto size-8 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">{filtre === 'non_lues' ? 'Aucune notification non lue.' : 'Aucune notification pour le moment.'}</p></div>}
        </div>}
      </section>

      {navigation.data?.access.administration && <NotificationsAdmin />}
    </div>
  </main>;
}
