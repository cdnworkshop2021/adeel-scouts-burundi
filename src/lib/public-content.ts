import { supabase } from "@/integrations/supabase/client";
import { resolveMedia } from "@/lib/site-content";

export const dateFr = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Bujumbura" });

/** Actualités visibles (jamais masquées ni en corbeille), plus récentes d'abord. */
export async function fetchArticles(limit?: number) {
  let q = supabase.from("articles").select("*").eq("visible", true).is("deleted_at", null).order("publie_le", { ascending: false });
  if (limit) q = q.limit(limit);
  const { data, error } = await q;
  if (error) throw error;
  const urls = await resolveMedia(data.map((a) => a.image_url));
  return data.map((a) => ({ ...a, image: a.image_url ? urls[a.image_url] : undefined }));
}
