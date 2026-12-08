-- Créer le registre principal des notifications internes administrables.
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titre text NOT NULL,
  message text NOT NULL,
  categorie text NOT NULL DEFAULT 'general',
  priorite text NOT NULL DEFAULT 'normale',
  lien text,
  tous boolean NOT NULL DEFAULT false,
  roles_cibles public.app_role[] NOT NULL DEFAULT '{}',
  cree_par uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT notifications_titre_valide CHECK (length(btrim(titre)) BETWEEN 1 AND 160),
  CONSTRAINT notifications_message_valide CHECK (length(btrim(message)) BETWEEN 1 AND 2000),
  CONSTRAINT notifications_categorie_valide CHECK (length(btrim(categorie)) BETWEEN 1 AND 60),
  CONSTRAINT notifications_priorite_valide CHECK (priorite IN ('normale', 'importante')),
  CONSTRAINT notifications_lien_interne CHECK (lien IS NULL OR (lien LIKE '/%' AND lien NOT LIKE '//%')),
  CONSTRAINT notifications_destinataire_requis CHECK (tous OR cardinality(roles_cibles) > 0)
);

-- Accorder l’accès technique aux membres connectés, sous réserve des règles de sécurité ci-dessous.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

-- Activer la protection ligne par ligne avant toute utilisation par l’application.
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Enregistrer séparément les destinataires précis afin de ne pas exposer la liste des autres destinataires.
CREATE TABLE public.notification_destinataires (
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (notification_id, user_id)
);

-- Autoriser la lecture des destinataires à la session connectée, avec des politiques restrictives.
GRANT SELECT ON public.notification_destinataires TO authenticated;
GRANT ALL ON public.notification_destinataires TO service_role;

-- Protéger les liens entre notifications et destinataires individuels.
ALTER TABLE public.notification_destinataires ENABLE ROW LEVEL SECURITY;

-- Enregistrer une lecture par membre et par notification pour calculer les messages non lus.
CREATE TABLE public.notification_lectures (
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lu_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notification_id, user_id)
);

-- Permettre à chaque membre de gérer uniquement ses propres lectures.
GRANT SELECT, INSERT, DELETE ON public.notification_lectures TO authenticated;
GRANT ALL ON public.notification_lectures TO service_role;

-- Protéger les dates de lecture personnelles.
ALTER TABLE public.notification_lectures ENABLE ROW LEVEL SECURITY;

-- Permettre à un membre de voir uniquement son propre lien de destinataire individuel.
CREATE POLICY notification_destinataires_lecture_personnelle
ON public.notification_destinataires
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Permettre à l’administrateur de vérifier les destinataires sans révéler cette liste aux autres membres.
CREATE POLICY notification_destinataires_lecture_admin
ON public.notification_destinataires
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Donner accès aux notifications actives destinées à tous, à un rôle du membre ou à son compte précis.
CREATE POLICY notifications_lecture_destinataire
ON public.notifications
FOR SELECT
TO authenticated
USING (
  deleted_at IS NULL
  AND (
    tous
    OR EXISTS (
      SELECT 1
      FROM public.user_roles AS roles_membre
      WHERE roles_membre.user_id = auth.uid()
        AND roles_membre.role = ANY(roles_cibles)
    )
    OR EXISTS (
      SELECT 1
      FROM public.notification_destinataires AS destinataire
      WHERE destinataire.notification_id = id
        AND destinataire.user_id = auth.uid()
    )
  )
);

-- Permettre aux administrateurs de consulter aussi les notifications archivées et celles des autres rôles.
CREATE POLICY notifications_lecture_admin
ON public.notifications
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Réserver la création manuelle des notifications aux administrateurs authentifiés.
CREATE POLICY notifications_creation_admin
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Réserver la modification, l’archivage et la restauration aux administrateurs authentifiés.
CREATE POLICY notifications_modification_admin
ON public.notifications
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Autoriser la suppression définitive manuelle uniquement après trente jours dans la corbeille.
CREATE POLICY notifications_suppression_admin
ON public.notifications
FOR DELETE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  AND deleted_at IS NOT NULL
  AND deleted_at <= now() - interval '30 days'
);

-- Permettre à chaque membre de retrouver uniquement ses propres lectures.
CREATE POLICY notification_lectures_lecture_personnelle
ON public.notification_lectures
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Permettre de marquer comme lue uniquement une notification active réellement destinée au membre.
CREATE POLICY notification_lectures_creation_personnelle
ON public.notification_lectures
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.notifications AS notification
    WHERE notification.id = notification_id
      AND notification.deleted_at IS NULL
  )
);

-- Permettre à chaque membre de remettre sa propre notification dans les non lues.
CREATE POLICY notification_lectures_suppression_personnelle
ON public.notification_lectures
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- Accélérer l’affichage chronologique de la cloche et de la page des notifications.
CREATE INDEX notifications_created_at_idx ON public.notifications (created_at DESC);

-- Accélérer la gestion des éléments actifs et de la corbeille.
CREATE INDEX notifications_deleted_at_idx ON public.notifications (deleted_at);

-- Accélérer le ciblage par rôle grâce à un index adapté aux tableaux PostgreSQL.
CREATE INDEX notifications_roles_cibles_idx ON public.notifications USING GIN (roles_cibles);

-- Accélérer la recherche des notifications individuelles d’un membre.
CREATE INDEX notification_destinataires_user_idx ON public.notification_destinataires (user_id, notification_id);

-- Accélérer le calcul des notifications non lues du membre connecté.
CREATE INDEX notification_lectures_user_idx ON public.notification_lectures (user_id, notification_id);

-- Créer l’alerte financière automatique sans accorder aux validateurs un droit d’écriture manuel.
CREATE FUNCTION public.notification_apres_depense()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insérer une notification visible par la Trésorerie et le CDE après chaque nouvelle dépense.
  INSERT INTO public.notifications (
    titre, message, categorie, priorite, lien, tous, roles_cibles, cree_par
  ) VALUES (
    'Nouvelle dépense à vérifier',
    'La dépense « ' || left(NEW.motif, 150) || ' » de ' || NEW.montant_bif || ' BIF attend une validation.',
    'tresorerie',
    'importante',
    '/tresorerie',
    false,
    ARRAY['tresorier', 'cde']::public.app_role[],
    NEW.cree_par
  );
  -- Retourner la dépense inchangée pour terminer normalement son enregistrement.
  RETURN NEW;
END;
$$;

-- Empêcher tout appel direct de la fonction technique par les utilisateurs de l’application.
REVOKE ALL ON FUNCTION public.notification_apres_depense() FROM PUBLIC, anon, authenticated;

-- Déclencher l’alerte seulement après l’enregistrement effectif de la dépense.
CREATE TRIGGER depenses_notification_apres_insert
AFTER INSERT ON public.depenses
FOR EACH ROW
EXECUTE FUNCTION public.notification_apres_depense();

-- Créer l’alerte sociale automatique en excluant les administrateurs techniques non habilités au SSI.
CREATE FUNCTION public.notification_apres_dossier_ssi()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  -- Préparer la liste des seules personnes autorisées à consulter le registre social.
  destinataires uuid[];
BEGIN
  -- Réunir le Chef de Groupe, le CDE et les membres de la Maîtrise possédant une habilitation SSI.
  SELECT coalesce(array_agg(DISTINCT personne.user_id), '{}'::uuid[])
  INTO destinataires
  FROM (
    SELECT roles_membre.user_id
    FROM public.user_roles AS roles_membre
    WHERE roles_membre.role IN ('chef_groupe', 'cde')
    UNION
    SELECT habilitation.user_id
    FROM public.ssi_habilitations AS habilitation
    INNER JOIN public.user_roles AS roles_membre ON roles_membre.user_id = habilitation.user_id
    WHERE roles_membre.role = 'maitre'
  ) AS personne;

  -- Ne créer aucune notification vide si aucune personne habilitée n’est encore configurée.
  IF cardinality(destinataires) > 0 THEN
    -- Enregistrer un message générique sans nom, contact, motif ou pièce justificative.
    INSERT INTO public.notifications (
      titre, message, categorie, priorite, lien, tous, roles_cibles, cree_par
    ) VALUES (
      'Nouvelle demande SSI',
      'Une nouvelle demande nécessite une vérification dans l’espace SSI.',
      'ssi',
      'importante',
      '/ssi',
      false,
      '{}',
      NEW.created_by
    );

    -- Associer individuellement la notification aux responsables sociaux autorisés.
    INSERT INTO public.notification_destinataires (notification_id, user_id)
    SELECT currval(pg_get_serial_sequence('public.notifications', 'id')), user_id
    FROM unnest(destinataires) AS user_id;
  END IF;

  -- Retourner le dossier inchangé pour préserver le parcours de demande existant.
  RETURN NEW;
END;
$$;

-- Empêcher tout appel direct de la fonction sociale par les utilisateurs de l’application.
REVOKE ALL ON FUNCTION public.notification_apres_dossier_ssi() FROM PUBLIC, anon, authenticated;

-- Déclencher l’alerte sociale seulement après l’enregistrement effectif du dossier.
CREATE TRIGGER ssi_dossiers_notification_apres_insert
AFTER INSERT ON public.ssi_dossiers
FOR EACH ROW
EXECUTE FUNCTION public.notification_apres_dossier_ssi();

-- Étendre la purge existante pour respecter la même conservation de trente jours des notifications.
CREATE OR REPLACE FUNCTION public.purge_corbeille()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Conserver le comportement existant : seuls l’administrateur et le Chef de Groupe lancent la purge.
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'chef_groupe')) THEN
    RETURN;
  END IF;
  -- Purger les contenus publics déjà arrivés à échéance.
  DELETE FROM public.site_textes WHERE deleted_at < now() - interval '30 days';
  DELETE FROM public.articles WHERE deleted_at < now() - interval '30 days';
  DELETE FROM public.galerie WHERE deleted_at < now() - interval '30 days';
  DELETE FROM public.historique WHERE deleted_at < now() - interval '30 days';
  DELETE FROM public.site_personnes WHERE deleted_at < now() - interval '30 days';
  DELETE FROM public.ssi_textes WHERE deleted_at < now() - interval '30 days';
  -- Réserver la purge des notifications internes à l’administrateur qui les administre.
  IF public.has_role(auth.uid(), 'admin') THEN
    DELETE FROM public.notifications WHERE deleted_at < now() - interval '30 days';
  END IF;
END;
$$;