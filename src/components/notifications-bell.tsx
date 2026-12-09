// Importer le client de requêtes pour maintenir le compteur à jour.
import { useQuery, useQueryClient } from '@tanstack/react-query';
// Importer l’appel serveur sécurisé des fonctions internes.
import { useServerFn } from '@tanstack/react-start';
// Importer le lien statique vers la page complète des notifications.
import { Link } from '@tanstack/react-router';
// Afficher une erreur compréhensible lorsqu’une lecture ne peut pas être enregistrée.
import { toast } from 'sonner';
// Importer les icônes accessibles de la cloche et des états de lecture.
import { Bell, CheckCheck, ChevronRight } from 'lucide-react';
// Importer le bouton partagé pour conserver l’apparence de l’espace privé.
import { Button } from '@/components/ui/button';
// Importer la fenêtre contextuelle qui affiche les dernières notifications sans quitter la page.
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
// Importer les fonctions serveur de lecture personnelle.
import { listMyNotifications, markAllNotificationsRead, markNotificationRead } from '@/lib/notifications.functions';
// Importer les utilitaires de comptage et de formatage partagés avec les tests.
import { formaterDateNotification, nombreNotificationsNonLues } from '@/lib/notifications';

// Afficher la cloche, le nombre de non lues et les alertes récentes du membre connecté.
export function NotificationsBell() {
  // Préparer les fonctions serveur pour les appels effectués depuis les boutons.
  const charger = useServerFn(listMyNotifications);
  // Préparer la lecture individuelle d’une notification.
  const marquerLue = useServerFn(markNotificationRead);
  // Préparer la lecture groupée de toutes les notifications.
  const marquerToutes = useServerFn(markAllNotificationsRead);
  // Accéder au cache commun pour synchroniser la cloche et la page de suivi.
  const client = useQueryClient();
  // Charger les notifications avec une actualisation périodique légère, sans tâche PostgreSQL programmée.
  const notifications = useQuery({ queryKey: ['notifications-mes'], queryFn: () => charger(), refetchInterval: 30_000, retry: false });
  // Calculer le nombre exact de messages non lus à partir de la liste reçue.
  const nonLues = nombreNotificationsNonLues(notifications.data ?? []);

  // Marquer un message comme lu avant d’ouvrir éventuellement son lien interne.
  async function ouvrirNotification(id: string, lien: string | null) {
    try {
    // Enregistrer la lecture sans bloquer durablement l’utilisateur en cas de lien absent.
    await marquerLue({ data: { id } });
    // Actualiser immédiatement le compteur après la lecture.
    await client.invalidateQueries({ queryKey: ['notifications-mes'] });
    // Ouvrir uniquement le lien interne déjà validé par le serveur et PostgreSQL.
    if (lien) window.location.assign(lien);
    } catch {
      // Garder le message visible et non lu si le serveur refuse la lecture.
      toast.error('Lecture de la notification impossible. Réessayez.');
    }
  }

  // Marquer toutes les notifications affichées comme lues en une seule action.
  async function toutMarquerLu() {
    try {
    // Appeler la fonction serveur protégée qui applique le même ciblage que la cloche.
    await marquerToutes();
    // Répercuter la lecture groupée sur tous les écrans ouverts.
    await client.invalidateQueries({ queryKey: ['notifications-mes'] });
    } catch {
      // Préserver le compteur existant en cas d’échec de l’écriture.
      toast.error('Lecture groupée impossible. Réessayez.');
    }
  }

  // Rendre la cloche et sa fenêtre contextuelle accessibles au clavier et aux lecteurs d’écran.
  return <Popover>
    <PopoverTrigger asChild>
      <Button variant="ghost" size="icon" className="relative ml-auto" aria-label={`Notifications : ${nonLues} non lue${nonLues > 1 ? 's' : ''}`} title="Notifications">
        <Bell className="size-5" />
        {nonLues > 0 && <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-[11px] font-bold text-secondary-foreground" aria-hidden="true">{nonLues > 99 ? '99+' : nonLues}</span>}
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" className="w-96 max-w-[calc(100vw-2rem)] p-0">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="font-display font-bold">Notifications</h2>
          <p className="text-xs text-muted-foreground">{nonLues === 0 ? 'Tout est lu' : `${nonLues} non lue${nonLues > 1 ? 's' : ''}`}</p>
        </div>
        <Button variant="ghost" size="sm" disabled={nonLues === 0} onClick={toutMarquerLu}><CheckCheck className="size-4" />Tout lire</Button>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {notifications.isPending ? <p className="p-5 text-sm text-muted-foreground">Chargement des notifications…</p> : notifications.error ? <div className="p-5"><p role="alert" className="text-sm text-destructive">Notifications indisponibles.</p><Button variant="outline" size="sm" className="mt-3" onClick={() => notifications.refetch()}>Réessayer</Button></div> : notifications.data.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Aucune notification pour le moment.</p> : notifications.data.slice(0, 8).map(notification => <Button key={notification.id} type="button" variant="ghost" onClick={() => ouvrirNotification(notification.id, notification.lien)} className={`flex h-auto w-full items-start justify-start gap-3 whitespace-normal rounded-none border-b border-border px-4 py-3 text-left last:border-0 hover:bg-muted ${notification.lu_le ? '' : 'bg-primary/5'}`}>
          <span className={`mt-2 size-2 shrink-0 rounded-full ${notification.lu_le ? 'bg-transparent' : 'bg-secondary'}`} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{notification.titre}</span>
            <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{notification.message}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{formaterDateNotification(notification.created_at)}</span>
          </span>
          {notification.lien && <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
        </Button>)}
      </div>
      <div className="border-t border-border p-2">
        <Button variant="ghost" className="w-full" asChild><Link to="/notifications">Voir toutes mes notifications</Link></Button>
      </div>
    </PopoverContent>
  </Popover>;
}
