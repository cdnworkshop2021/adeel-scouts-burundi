-- Stocker les règles d’événements sans configuration figée dans le code applicatif.
CREATE TABLE public.notification_regles (
 code text PRIMARY KEY CHECK (code IN ('depense','ssi')),
 libelle text NOT NULL,
 actif boolean NOT NULL DEFAULT true,
 titre text NOT NULL CHECK (length(btrim(titre)) BETWEEN 1 AND 160),
 message text NOT NULL CHECK (length(btrim(message)) BETWEEN 1 AND 2000),
 priorite text NOT NULL DEFAULT 'importante' CHECK (priorite IN ('normale','importante')),
 roles_cibles public.app_role[] NOT NULL DEFAULT '{}',
 updated_at timestamptz NOT NULL DEFAULT now(),
 -- Empêcher un réglage financier de divulguer des alertes aux rôles sans accès financier.
 CHECK ((code='ssi' AND cardinality(roles_cibles)=0) OR (code='depense' AND cardinality(roles_cibles)>0 AND roles_cibles <@ ARRAY['admin','chef_groupe','maitre','cde','tresorier']::public.app_role[]))
);
-- Accorder uniquement la lecture et la modification requises par les réglages administratifs.
GRANT SELECT, UPDATE ON public.notification_regles TO authenticated;
GRANT ALL ON public.notification_regles TO service_role;
ALTER TABLE public.notification_regles ENABLE ROW LEVEL SECURITY;
CREATE POLICY notification_regles_admin_read ON public.notification_regles FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY notification_regles_admin_update ON public.notification_regles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
-- Initialiser les deux raccordements techniques ; leurs textes et leur activation sont ensuite éditables.
INSERT INTO public.notification_regles (code,libelle,titre,message,roles_cibles) VALUES
 ('depense','Nouvelle dépense','Nouvelle dépense à vérifier','Une nouvelle dépense attend une vérification dans l’espace Trésorerie.',ARRAY['tresorier','cde']::public.app_role[]),
 ('ssi','Nouvelle demande SSI','Nouvelle demande SSI','Une nouvelle demande nécessite une vérification dans l’espace SSI.','{}');
-- Identifier la provenance technique indépendamment de la rubrique éditable du message.
ALTER TABLE public.notifications ADD COLUMN regle_code text REFERENCES public.notification_regles(code);
-- Permettre les alertes sociales destinées uniquement à des comptes habilités individuellement.
ALTER TABLE public.notifications DROP CONSTRAINT notifications_destinataire_requis;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_destinataire_requis CHECK (tous OR cardinality(roles_cibles)>0 OR regle_code='ssi');
-- Interdire les liens ambigus que les navigateurs pourraient interpréter comme un autre domaine.
ALTER TABLE public.notifications DROP CONSTRAINT notifications_lien_interne;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_lien_interne CHECK (lien IS NULL OR (lien ~ '^/[A-Za-z0-9/_-]*$'));

-- Vérifier uniquement la capacité du titulaire de la session, jamais une identité fournie par le client.
CREATE FUNCTION public.peut_recevoir_notification(_notification uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS (
 SELECT 1 FROM public.notifications n WHERE n.id=_notification AND n.deleted_at IS NULL
 -- Une habilitation SSI retirée enlève immédiatement l’accès aux anciennes alertes.
 AND (n.regle_code IS DISTINCT FROM 'ssi' OR public.can_access_ssi())
 AND (n.tous OR EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=auth.uid() AND r.role=ANY(n.roles_cibles))
 OR EXISTS(SELECT 1 FROM public.notification_destinataires d WHERE d.notification_id=n.id AND d.user_id=auth.uid()))
 );
$$;
REVOKE ALL ON FUNCTION public.peut_recevoir_notification(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.peut_recevoir_notification(uuid) TO authenticated,service_role;
-- Appliquer exactement la même capacité aux notifications personnelles et aux écritures de lecture.
DROP POLICY notifications_lecture_destinataire ON public.notifications;
CREATE POLICY notifications_lecture_destinataire ON public.notifications FOR SELECT TO authenticated USING (public.peut_recevoir_notification(id));
DROP POLICY notification_lectures_creation_personnelle ON public.notification_lectures;
CREATE POLICY notification_lectures_creation_personnelle ON public.notification_lectures FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid() AND public.peut_recevoir_notification(notification_id));

-- Créer l’alerte financière dans la même transaction que la dépense, selon les réglages sauvegardés.
CREATE OR REPLACE FUNCTION public.notification_apres_depense() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE regle public.notification_regles%ROWTYPE;
BEGIN
 SELECT * INTO regle FROM public.notification_regles WHERE code='depense' AND actif;
 IF FOUND THEN
 INSERT INTO public.notifications(titre,message,categorie,priorite,lien,tous,roles_cibles,cree_par,regle_code)
 VALUES(regle.titre,regle.message,'tresorerie',regle.priorite,'/tresorerie',false,regle.roles_cibles,NEW.cree_par,'depense');
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.notification_apres_depense() FROM PUBLIC,anon,authenticated;
-- Créer l’alerte SSI sans noms, motifs, contacts ou documents provenant du dossier.
CREATE OR REPLACE FUNCTION public.notification_apres_dossier_ssi() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE regle public.notification_regles%ROWTYPE; notification_creee uuid; destinataires uuid[];
BEGIN
 SELECT * INTO regle FROM public.notification_regles WHERE code='ssi' AND actif;
 IF NOT FOUND THEN RETURN NEW; END IF;
 SELECT coalesce(array_agg(DISTINCT p.user_id),'{}'::uuid[]) INTO destinataires FROM (
 SELECT r.user_id FROM public.user_roles r WHERE r.role IN ('chef_groupe','cde')
 UNION SELECT h.user_id FROM public.ssi_habilitations h JOIN public.user_roles r ON r.user_id=h.user_id WHERE r.role='maitre'
 ) p JOIN public.profiles profil ON profil.id=p.user_id;
 IF cardinality(destinataires)>0 THEN
 INSERT INTO public.notifications(titre,message,categorie,priorite,lien,tous,roles_cibles,cree_par,regle_code)
 VALUES(regle.titre,regle.message,'ssi',regle.priorite,'/ssi',false,'{}',NEW.created_by,'ssi') RETURNING id INTO notification_creee;
 INSERT INTO public.notification_destinataires(notification_id,user_id) SELECT notification_creee,d.user_id FROM unnest(destinataires) d(user_id);
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.notification_apres_dossier_ssi() FROM PUBLIC,anon,authenticated;
