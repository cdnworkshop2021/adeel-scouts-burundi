import { Link, useRouterState, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { LayoutDashboard, Users, Wallet, HeartHandshake, FileText, ShieldCheck, Settings, LogOut, ExternalLink, X, Bell } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { ROLE_LABELS } from '@/lib/admin-access';
import { privateNavigationOptions } from '@/lib/site-settings-query';
import logo from '@/assets/logo-adeel.jpeg.asset.json';
import { Button } from '@/components/ui/button';
// Afficher les notifications personnelles dans la barre commune des espaces privés.
import { NotificationsBell } from '@/components/notifications-bell';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger, useSidebar } from '@/components/ui/sidebar';

function PrivateSidebar() {
  const nav = useQuery(privateNavigationOptions);
  const pathname = useRouterState({ select: s => s.location.pathname });
  const { setOpenMobile, isMobile } = useSidebar();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  useEffect(() => { setOpenMobile(false); }, [pathname, setOpenMobile]);
  const a = nav.data?.access;
  const items = [
    { to: '/tableau-de-bord', label: 'Mon espace', icon: LayoutDashboard, visible: true },
    // Chaque compte connecté possède une page personnelle, sans accès aux messages des autres.
    { to: '/notifications', label: 'Notifications', icon: Bell, visible: true },
    { to: '/unites', label: 'Unités scoutes', icon: Users, visible: a?.units },
    { to: '/tresorerie', label: 'Trésorerie', icon: Wallet, visible: a?.finances },
    { to: '/ssi', label: 'SSI - ADEEL', icon: HeartHandshake, visible: a?.ssi },
    { to: '/contenus', label: 'Gestion des contenus', icon: FileText, visible: a?.content },
    { to: '/administration', label: 'Comptes et accès', icon: ShieldCheck, visible: a?.administration },
    { to: '/parametres', label: 'Paramètres du site', icon: Settings, visible: a?.settings },
  ] as const;
  async function signOut() {
    setBusy(true);
    await client.cancelQueries();
    const { error } = await supabase.auth.signOut();
    if (error) { setBusy(false); toast.error('Déconnexion impossible. Réessayez.'); return; }
    client.clear();
    await navigate({ to: '/auth', search: { redirect: undefined }, replace: true });
  }
  return <Sidebar collapsible="icon">
    <SidebarHeader className="border-b border-sidebar-border p-3">
      <div className="flex items-center gap-3"><img src={logo.url} alt="Groupe Scout ADEEL" className="size-8 shrink-0 object-contain" /><span className="font-display font-bold text-primary group-data-[collapsible=icon]:hidden">ADEEL Scouts</span>
        {isMobile && <Button variant="ghost" size="icon" className="ml-auto" aria-label="Fermer le menu" onClick={() => setOpenMobile(false)}><X /></Button>}
      </div>
    </SidebarHeader>
    <SidebarContent className="px-2 py-5"><nav aria-label="Navigation de l’espace privé"><SidebarMenu>
      {items.filter(i => i.visible).map(i => <SidebarMenuItem key={i.to}><SidebarMenuButton asChild tooltip={i.label} isActive={pathname === i.to} className="h-11 data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground">
        <Link to={i.to} onClick={() => setOpenMobile(false)}><i.icon /><span>{i.label}</span></Link>
      </SidebarMenuButton></SidebarMenuItem>)}
    </SidebarMenu></nav>
    {nav.isPending && <p className="p-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">Chargement des accès…</p>}
    {nav.error && <div className="p-2 group-data-[collapsible=icon]:hidden"><p role="alert" className="text-xs text-destructive">Accès indisponibles.</p><Button variant="ghost" size="sm" onClick={() => nav.refetch()}>Réessayer</Button></div>}
    </SidebarContent>
    <SidebarFooter className="border-t border-sidebar-border p-2">
      <div className="p-2 group-data-[collapsible=icon]:hidden"><p className="break-words font-semibold">{nav.data?.name || 'Mon compte'}</p><p className="text-xs text-muted-foreground">{nav.data?.roles.map(r => ROLE_LABELS[r]).join(' · ') || 'Membre'}</p></div>
      <SidebarMenu><SidebarMenuItem><SidebarMenuButton asChild tooltip="Site public"><Link to="/"><ExternalLink /><span>Site public</span></Link></SidebarMenuButton></SidebarMenuItem>
        <SidebarMenuItem><SidebarMenuButton tooltip="Se déconnecter" disabled={busy} onClick={signOut}><LogOut /><span>Se déconnecter</span></SidebarMenuButton></SidebarMenuItem></SidebarMenu>
    </SidebarFooter>
  </Sidebar>;
}

export function PrivateShell({ children }: { children: ReactNode }) {
  const privateRoute = useRouterState({ select: s => s.matches.some(m => m.routeId === '/_authenticated') });
  if (!privateRoute) return children;
  return <SidebarProvider><PrivateSidebar /><div className="min-w-0 flex-1">
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card px-4"><SidebarTrigger aria-label="Ouvrir ou replier le menu" title="Ouvrir ou replier le menu" /><span className="text-sm font-semibold text-secondary">Espace membres</span><NotificationsBell /></header>
    {children}
  </div></SidebarProvider>;
}