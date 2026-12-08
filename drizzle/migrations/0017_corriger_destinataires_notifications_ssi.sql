-- Remplacer la fonction d’alerte sociale par une association directe à l’identifiant UUID créé.
CREATE OR REPLACE FUNCTION public.notification_apres_dossier_ssi()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  -- Préparer la liste des seules personnes autorisées à consulter le registre social.
  destinataires uuid[];
  -- Conserver l’identifiant UUID retourné par l’insertion de la notification.
  notification_creee uuid;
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
    -- Enregistrer un message générique et récupérer directement son identifiant UUID.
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
    )
    RETURNING id INTO notification_creee;

    -- Associer la notification créée à chaque responsable social autorisé.
    INSERT INTO public.notification_destinataires (notification_id, user_id)
    SELECT notification_creee, destinataire.user_id
    FROM unnest(destinataires) AS destinataire(user_id);
  END IF;

  -- Retourner le dossier inchangé pour préserver le parcours de demande existant.
  RETURN NEW;
END;
$$;

-- Conserver l’interdiction d’appeler directement cette fonction technique.
REVOKE ALL ON FUNCTION public.notification_apres_dossier_ssi() FROM PUBLIC, anon, authenticated;