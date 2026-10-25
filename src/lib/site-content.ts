import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const BUCKET = "site-media";

/** Envoie une image dans l'espace médias du site et renvoie son chemin. */
export async function uploadMedia(file: File, dossier: string): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${dossier}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

/** Transforme des chemins stockés en adresses affichables (liens temporaires d'une semaine). */
export async function resolveMedia(paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => !!p))];
  if (!list.length) return {};
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(list, 60 * 60 * 24 * 7);
  const out: Record<string, string> = {};
  (data ?? []).forEach((d) => { if (d.path && d.signedUrl) out[d.path] = d.signedUrl; });
  return out;
}

/** Vrai si l'utilisateur connecté peut modifier le contenu public (administrateur ou Chef de Groupe). */
export function useIsEditor() {
  const [editor, setEditor] = useState(false);
  useEffect(() => {
    let actif = true;
    async function check() {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user.id;
      if (!uid) { if (actif) setEditor(false); return; }
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", uid);
      if (actif) setEditor((roles ?? []).some((r) => r.role === "admin" || r.role === "chef_groupe"));
    }
    check();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { check(); });
    return () => { actif = false; subscription.unsubscribe(); };
  }, []);
  return editor;
}
