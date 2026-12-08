-- Retirer l’ancienne règle qui exposait toutes les configurations de don sans condition.
DROP POLICY site_dons_read ON public.site_dons;

-- Autoriser les visiteurs et les membres à lire uniquement la configuration active des dons.
CREATE POLICY site_dons_read
ON public.site_dons
FOR SELECT
TO anon, authenticated
USING (id = 1 AND actif = true);

-- Permettre aux seuls administrateurs de consulter aussi la configuration inactive pour la gérer.
CREATE POLICY site_dons_admin_select
ON public.site_dons
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Préciser l’intention de la règle publique pour faciliter les futurs contrôles de sécurité.
COMMENT ON POLICY site_dons_read ON public.site_dons IS 'Lecture publique limitée à la configuration active des dons ; la configuration inactive reste réservée aux administrateurs.';