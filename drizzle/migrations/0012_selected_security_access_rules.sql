-- Ne rendre publique que la fiche officielle des coordonnées du Groupe.
ALTER POLICY site_settings_read ON public.site_parametres_globaux
  USING (id = 1);

-- Contrôler aussi la nouvelle version d'une dépense après les protections du déclencheur.
ALTER POLICY depenses_update ON public.depenses
  WITH CHECK (
    -- L'auteur conserve uniquement la modification de sa demande encore en attente.
    (statut = 'en_attente' AND cree_par = (SELECT auth.uid()) AND valide_par IS NULL AND valide_le IS NULL)
    OR
    -- Un validateur traite uniquement la demande d'une autre personne et signe sa décision.
    (statut IN ('validee', 'refusee') AND (SELECT public.can_validate_depense())
      AND cree_par <> (SELECT auth.uid()) AND valide_par = (SELECT auth.uid()) AND valide_le IS NOT NULL)
  );

-- N'autoriser les visiteurs à télécharger que les médias effectivement publiés.
ALTER POLICY "Lecture publique medias" ON storage.objects
  USING (
    bucket_id = 'site-media'
    AND (
      -- Les actualités masquées ou mises en corbeille ne rendent pas leurs photos publiques.
      EXISTS (SELECT 1 FROM public.articles a WHERE a.image_url = storage.objects.name AND a.visible AND a.deleted_at IS NULL)
      OR
      -- La galerie ne partage que les images des entrées visibles et actives.
      EXISTS (SELECT 1 FROM public.galerie g WHERE g.image_url = storage.objects.name AND g.visible AND g.deleted_at IS NULL)
      OR
      -- Les photographies historiques suivent la même règle de publication.
      EXISTS (SELECT 1 FROM public.historique h WHERE h.photo_url = storage.objects.name AND h.visible AND h.deleted_at IS NULL)
      OR
      -- Les portraits ne sont publics que lorsque leur fiche est publiée.
      EXISTS (SELECT 1 FROM public.site_personnes p WHERE p.photo_url = storage.objects.name AND p.visible AND p.deleted_at IS NULL)
      OR
      -- Les éditeurs connectés conservent la consultation des brouillons et de la corbeille.
      CASE WHEN (SELECT auth.uid()) IS NOT NULL THEN
        (SELECT public.has_role((SELECT auth.uid()), 'admin'))
        OR (SELECT public.has_role((SELECT auth.uid()), 'chef_groupe'))
      ELSE false END
    )
  );