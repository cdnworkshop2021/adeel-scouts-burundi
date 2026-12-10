-- Étendre les événements disponibles sans modifier les rôles ni les affectations existantes.
ALTER TABLE public.notification_regles DROP CONSTRAINT notification_regles_code_check;
ALTER TABLE public.notification_regles ADD CONSTRAINT notification_regles_code_check CHECK(code IN ('depense','ssi','activite','role'));
ALTER TABLE public.notification_regles DROP CONSTRAINT notification_regles_check;
ALTER TABLE public.notification_regles ADD CONSTRAINT notification_regles_check CHECK((code IN ('ssi','activite','role') AND cardinality(roles_cibles)=0) OR (code='depense' AND cardinality(roles_cibles)>0 AND roles_cibles <@ ARRAY['admin','chef_groupe','maitre','cde','tresorier']::public.app_role[]));
-- Initialiser les modèles des nouveaux événements ; leurs contenus restent éditables.
INSERT INTO public.notification_regles(code,libelle,titre,message,priorite) VALUES
('activite','Activité d’unité','Activité d’unité mise à jour','Consultez les activités de votre unité pour prendre connaissance des nouveautés.','normale'),
('role','Changement de rôle','Droits d’accès mis à jour','Un rôle a été ajouté ou retiré. Consultez votre espace personnel ou la gestion des comptes.','importante');
-- Conserver l’unité concernée pour recontrôler les affectations actuelles à chaque consultation.
ALTER TABLE public.notifications ADD COLUMN unit_code text;
CREATE INDEX notifications_unit_code_idx ON public.notifications(unit_code);
ALTER TABLE public.notifications DROP CONSTRAINT notifications_destinataire_requis;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_destinataire_requis CHECK(tous OR cardinality(roles_cibles)>0 OR coalesce(regle_code IN ('ssi','activite','role'),false));
-- Créer des messages génériques et des destinataires individuels, sans exposer les fiches métiers.
CREATE FUNCTION public.notification_apres_activite_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE regle public.notification_regles%ROWTYPE; cible uuid; unite text; personnes uuid[]; nouvelle uuid; origine uuid;
BEGIN
 IF TG_TABLE_NAME='unit_activities' THEN
 -- Éviter une alerte lors d’une écriture qui ne change aucun renseignement de l’activité.
 IF TG_OP='UPDATE' AND NEW IS NOT DISTINCT FROM OLD THEN RETURN NEW; END IF;
 SELECT * INTO regle FROM public.notification_regles WHERE code='activite' AND actif;
 IF NOT FOUND THEN RETURN NEW; END IF;
 unite:=NEW.unit_code;
 SELECT coalesce(array_agg(DISTINCT p.id),'{}'::uuid[]) INTO personnes FROM public.profiles p WHERE
 EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role IN ('admin','chef_groupe','maitre','cde'))
 OR (EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='responsable_unite') AND EXISTS(SELECT 1 FROM public.unit_assignments a WHERE a.user_id=p.id AND a.unit_code=unite));
 ELSE
 -- Un changement de rôle concerne son titulaire et l’administration, sans diffusion générale.
 IF TG_OP='DELETE' THEN cible:=OLD.user_id; ELSE cible:=NEW.user_id; END IF;
 SELECT * INTO regle FROM public.notification_regles WHERE code='role' AND actif;
 IF NOT FOUND THEN RETURN coalesce(NEW,OLD); END IF;
 SELECT coalesce(array_agg(DISTINCT p.id),'{}'::uuid[]) INTO personnes FROM public.profiles p WHERE p.id=cible OR EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='admin');
 END IF;
 IF cardinality(personnes)>0 THEN
 origine:=coalesce(auth.uid(),personnes[1]);
 INSERT INTO public.notifications(titre,message,categorie,priorite,lien,tous,roles_cibles,cree_par,regle_code,unit_code)
 VALUES(regle.titre,regle.message,regle.code,regle.priorite,CASE WHEN regle.code='activite' THEN '/unites' ELSE '/tableau-de-bord' END,false,'{}',origine,regle.code,unite) RETURNING id INTO nouvelle;
 INSERT INTO public.notification_destinataires(notification_id,user_id) SELECT nouvelle,p FROM unnest(personnes) p;
 END IF;
 RETURN coalesce(NEW,OLD);
END;
$$;
REVOKE ALL ON FUNCTION public.notification_apres_activite_role() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER unit_activities_notification AFTER INSERT OR UPDATE ON public.unit_activities FOR EACH ROW EXECUTE FUNCTION public.notification_apres_activite_role();
CREATE TRIGGER user_roles_notification AFTER INSERT OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.notification_apres_activite_role();
-- Recontrôler l’accès actuel à l’unité, comme l’accès social, même après un retrait d’affectation.
CREATE OR REPLACE FUNCTION public.peut_recevoir_notification(_notification uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.notifications n WHERE n.id=_notification AND n.deleted_at IS NULL
 AND (n.regle_code IS DISTINCT FROM 'ssi' OR public.can_access_ssi())
 AND (n.regle_code IS DISTINCT FROM 'activite' OR public.can_access_unit(n.unit_code,false))
 AND (n.tous OR EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=auth.uid() AND r.role=ANY(n.roles_cibles)) OR EXISTS(SELECT 1 FROM public.notification_destinataires d WHERE d.notification_id=n.id AND d.user_id=auth.uid())));
$$;
REVOKE ALL ON FUNCTION public.peut_recevoir_notification(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.peut_recevoir_notification(uuid) TO authenticated,service_role;