// Définir une fonction publique dont toutes les autorisations sont vérifiées côté serveur.
import { createServerFn } from '@tanstack/react-start';
// Créer un lecteur anonyme pour respecter les règles de publication des contenus.
import { createClient } from '@supabase/supabase-js';
// Réutiliser les types de la base générés par Lovable Cloud.
import type { Database } from '@/integrations/supabase/types';
// Réutiliser la validation des chemins et le filtrage de la liste autorisée.
import { mediaPathsSchema, publishedMediaPaths } from './media-access';

// Délivrer des liens temporaires uniquement pour les images réellement publiées.
export const getPublishedMedia = createServerFn({ method: 'POST' })
  // Rejeter les demandes trop volumineuses ou les chemins externes avant tout accès.
  .inputValidator(mediaPathsSchema)
  // Ignorer toute identité fournie par le navigateur : cette lecture reste toujours anonyme.
  .handler(async ({ data }) => {
    // Éviter les accès à la base lorsque la demande est vide.
    if (data.length === 0) return {} as Record<string, string>;
    // Charger la connexion publique uniquement pendant l'exécution côté serveur.
    const url = process.env['SUPABASE_URL'];
    // Employer la clé de lecture publique pour vérifier les contenus accessibles aux visiteurs.
    const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    // Ne jamais transmettre une adresse interne de serveur au navigateur.
    const browserUrl = import.meta.env['VITE_SUPABASE_URL'];
    // Refuser la délivrance si la configuration de connexion est absente.
    if (!url || !key || !browserUrl) throw new Error('Photos momentanément indisponibles.');
    // Construire un client sans session utilisateur ni conservation de jetons.
    const reader = createClient<Database>(url, key, {
      // Désactiver la persistance et le renouvellement d'une session anonyme.
      auth: { persistSession: false, autoRefreshToken: false },
      // Adapter les clés publiques opaques sans les traiter comme des jetons utilisateur.
      global: { fetch: (input, init) => {
        // Reprendre les en-têtes préparés par le client de données.
        const headers = new Headers(init?.headers);
        // Retirer uniquement le faux jeton qui reprend la clé publique opaque.
        if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
        // Fournir la clé publique dans son en-tête dédié.
        headers.set('apikey', key);
        // Effectuer la lecture anonyme protégée par les politiques de publication.
        return fetch(input, { ...init, headers });
      } },
    });
    // Vérifier les quatre sources éditoriales sans lire leurs textes ni leurs données personnelles.
    const results = await Promise.all([
      // Chercher uniquement les couvertures d'actualités visibles hors corbeille.
      reader.from('articles').select('image_url').in('image_url', data).eq('visible', true).is('deleted_at', null).limit(100),
      // Chercher uniquement les photographies de galerie effectivement publiées.
      reader.from('galerie').select('image_url').in('image_url', data).eq('visible', true).is('deleted_at', null).limit(100),
      // Vérifier également les photographies historiques accessibles au public.
      reader.from('historique').select('photo_url').in('photo_url', data).eq('visible', true).is('deleted_at', null).limit(100),
      // Vérifier les portraits des personnes dont la fiche est publiée.
      reader.from('site_personnes').select('photo_url').in('photo_url', data).eq('visible', true).is('deleted_at', null).limit(100),
    ]);
    // Ne signer aucun fichier si une des vérifications échoue.
    if (results.some(result => result.error)) throw new Error('Photos momentanément indisponibles.');
    // Rassembler uniquement les chemins retournés par les lectures anonymes autorisées.
    const published = results.flatMap(result => (result.data ?? []).map(row => 'image_url' in row ? row.image_url : row.photo_url));
    // Écarter les fichiers cachés, supprimés, non référencés ou appartenant au SSI.
    const allowed = publishedMediaPaths(data, published);
    // Une demande sans publication correspondante ne donne aucun lien de téléchargement.
    if (allowed.length === 0) return {} as Record<string, string>;
    // Charger le client privilégié uniquement après autorisation de chaque chemin par sa publication.
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    // Signer exclusivement le bucket éditorial, pour cinq minutes plutôt qu'une semaine.
    const signed = await supabaseAdmin.storage.from('site-media').createSignedUrls(allowed, 300);
    // Refuser les erreurs de signature sans révéler de détails internes.
    if (signed.error) throw new Error('Photos momentanément indisponibles.');
    // Préparer le dictionnaire de liens à afficher sur les pages existantes.
    const out: Record<string, string> = {};
    // Ne transmettre que les liens correspondant à la liste autorisée précédemment.
    for (const item of signed.data ?? []) {
      // Ignorer les résultats incomplets ou étrangers à la demande vérifiée.
      if (!item.path || !item.signedUrl || !allowed.includes(item.path)) continue;
      // Extraire le chemin signé sans divulguer l'adresse serveur interne.
      const target = new URL(item.signedUrl, url);
      // Conserver la signature tout en utilisant l'adresse publique accessible au navigateur.
      out[item.path] = `${browserUrl.replace(/\/+$/, '')}${target.pathname}${target.search}`;
    }
    // Renvoyer seulement les liens autorisés, jamais la liste générale des fichiers.
    return out;
  });