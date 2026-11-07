import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      throw redirect({
        to: "/auth",
        search: { redirect: location.href },
      });
    }
    if (data.user.app_metadata?.["must_change_password"] === true) {
      throw redirect({ to: "/changer-mot-de-passe" });
    }
  },
  component: () => <Outlet />,
});
