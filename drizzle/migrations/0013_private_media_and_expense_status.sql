-- Employer le statut de rejet déjà utilisé par la trésorerie.
ALTER POLICY depenses_update ON public.depenses
  WITH CHECK (
    -- Une demande en attente reste modifiable uniquement par son auteur.
    (statut = 'en_attente' AND cree_par = (SELECT auth.uid()) AND valide_par IS NULL AND valide_le IS NULL)
    OR
    -- La validation ou le rejet est signé par un validateur distinct de l'auteur.
    (statut IN ('validee', 'rejetee') AND (SELECT public.can_validate_depense())
      AND cree_par <> (SELECT auth.uid()) AND valide_par = (SELECT auth.uid()) AND valide_le IS NOT NULL)
  );

-- Supprimer l'accès direct anonyme : la délivrance publique vérifie désormais chaque publication.
ALTER POLICY "Lecture publique medias" ON storage.objects TO authenticated
  USING (
    -- Le périmètre demeure strictement limité aux médias du site, jamais aux justificatifs SSI.
    bucket_id = 'site-media'
    AND (SELECT auth.uid()) IS NOT NULL
    AND (
      -- Un propriétaire connecté accède à ses propres fichiers.
      owner_id = (SELECT auth.uid()::text)
      OR
      -- Les administrateurs gèrent aussi les contenus préparés par les autres éditeurs.
      (SELECT public.has_role((SELECT auth.uid()), 'admin'))
      OR
      -- Le Chef de Groupe conserve sa capacité existante de gestion éditoriale.
      (SELECT public.has_role((SELECT auth.uid()), 'chef_groupe'))
    )
  );