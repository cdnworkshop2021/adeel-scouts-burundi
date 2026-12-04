import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
// Réserver la signature publique aux médias dont la publication a été vérifiée côté serveur.
import { getPublishedMedia } from "@/lib/media.functions";

const BUCKET = "site-media";

/** Envoie une image dans l'espace médias du site et renvoie son chemin. */
export async function uploadMedia(file: File, dossier: string): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${dossier}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

/** Afficher les médias publiés ; les brouillons restent accessibles uniquement aux éditeurs autorisés. */
export async function resolveMedia(paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  // Retirer les chemins vides et les doublons sans élargir le périmètre demandé.
  const list = [...new Set(paths.filter((p): p is string => !!p))];
  // Ne pas solliciter le serveur lorsqu'aucune image n'est nécessaire.
  if (!list.length) return {};
  // Accumuler les liens autorisés pour chaque lot de cent images au maximum.
  const out: Record<string, string> = {};
  // Respecter la limite de validation sans limiter le nombre de photos des pages existantes.
  for (let offset = 0; offset < list.length; offset += 100) {
    // Transmettre uniquement les chemins du lot courant au contrôle de publication.
    Object.assign(out, await getPublishedMedia({ data: list.slice(offset, offset + 100) }));
  }
  // Ne rechercher des brouillons que dans le navigateur d'un utilisateur connecté.
  if (typeof window !== 'undefined' && list.some(path => !out[path])) {
    // Lire la session uniquement pour éviter une requête anonyme inutile ; les droits sont vérifiés en base.
    const { data: session } = await supabase.auth.getSession();
    // Sans session, aucun chemin privé ne doit être demandé directement au stockage.
    if (session.session) {
      // Demander uniquement les fichiers non publiés, sous les droits réels de l'utilisateur connecté.
      const { data } = await supabase.storage.from(BUCKET).createSignedUrls(list.filter(path => !out[path]), 300);
      // Conserver seulement les signatures que les règles du stockage ont effectivement autorisées.
      (data ?? []).forEach(item => { if (item.path && item.signedUrl) out[item.path] = item.signedUrl; });
    }
  }
  // Retourner les liens publiés ou privés explicitement autorisés, sans contourner les permissions.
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
