import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type DonsConfig = { actif: boolean; titre: string; message: string; coordonnees: string; whatsapp: string };

export function useDonsConfig() {
  return useQuery({
    queryKey: ["site-dons"],
    queryFn: async (): Promise<DonsConfig | null> => {
      const { data } = await supabase.from("site_dons").select("actif, titre, message, coordonnees, whatsapp").eq("id", 1).maybeSingle();
      return data;
    },
  });
}

export function lienWhatsApp(numero: string) {
  const n = numero.replace(/\D/g, "");
  return n ? `https://wa.me/${n}?text=${encodeURIComponent("Bonjour, je souhaite faire un don au Groupe Scout ADEEL.")}` : "";
}
