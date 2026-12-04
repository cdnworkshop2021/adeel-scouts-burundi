-- Conserver les quatre identifiants de branches existants sans créer un niveau supplémentaire.
CREATE TABLE public.unit_settings (
  -- Utiliser le code existant comme identifiant stable de la configuration.
  unit_code text PRIMARY KEY CHECK (unit_code IN ('meute','troupe','grappe','route')),
  -- Administrer le nom de la carte sans modifier les identifiants des membres existants.
  name text NOT NULL,
  -- Administrer l'appellation des membres de la branche.
  branch text NOT NULL,
  -- Administrer le nom de ses subdivisions, sans simuler de subdivisions nouvelles.
  subgroup_label text NOT NULL,
  -- Afficher un responsable renseigné par l'administration, sans lui attribuer de droits via ce champ.
  leader_name text NOT NULL DEFAULT '',
  -- Mémoriser la date de modification de la configuration.
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- Accorder la lecture authentifiée et la mise à jour sous contrôle des politiques.
GRANT SELECT, UPDATE ON public.unit_settings TO authenticated;
-- Permettre les opérations techniques privilégiées de gestion de la configuration.
GRANT ALL ON public.unit_settings TO service_role;
-- Activer les protections avant de définir les conditions d'accès.
ALTER TABLE public.unit_settings ENABLE ROW LEVEL SECURITY;
-- Les configurations sont accessibles uniquement pour les branches autorisées au lecteur.
CREATE POLICY unit_settings_read ON public.unit_settings FOR SELECT TO authenticated
 USING (public.can_access_unit(unit_code, false) OR (SELECT public.has_role((SELECT auth.uid()),'admin')));
-- Seuls les administrateurs existants modifient les appellations et responsables affichés.
CREATE POLICY unit_settings_update ON public.unit_settings FOR UPDATE TO authenticated
 USING ((SELECT public.has_role((SELECT auth.uid()),'admin')))
 WITH CHECK ((SELECT public.has_role((SELECT auth.uid()),'admin')));
-- Migrer uniquement les quatre configurations déjà connues, sans créer de faux membres ou responsables.
INSERT INTO public.unit_settings(unit_code,name,branch,subgroup_label) VALUES
 ('meute','La Meute','Louveteaux','Sizaines'),
 ('troupe','La Troupe','Éclaireurs','Patrouilles'),
 ('grappe','La Grappe','Compagnons','Sections'),
 ('route','La Route','Routiers','Équipes');

-- Appliquer la règle approuvée : seul le Trésorier soumet une nouvelle dépense.
CREATE OR REPLACE FUNCTION public.can_submit_depense() RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $function$
 -- Vérifier le rôle réel enregistré en base, jamais une déclaration du navigateur.
 SELECT public.has_role(auth.uid(),'tresorier')
$function$;

-- Calculer les indicateurs en une seule lecture, avec les droits du demandeur et sans contournement RLS.
CREATE OR REPLACE FUNCTION public.cockpit_snapshot() RETURNS jsonb
 LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $function$
 WITH
 -- Limiter explicitement les membres au périmètre des branches accessibles.
 members AS (SELECT unit_code,subgroup FROM public.unit_members WHERE status='actif' AND public.can_access_unit(unit_code,false)),
 -- Calculer les dépenses seulement pour les lecteurs financiers autorisés.
 expenses AS (SELECT statut,montant_bif,cree_par FROM public.depenses WHERE (SELECT public.can_read_finances())),
 -- Les dossiers sociaux ne sont lus qu'après contrôle de l'habilitation SSI.
 dossiers AS (SELECT statut FROM public.ssi_dossiers WHERE (SELECT public.can_access_ssi())),
 -- Fixer la date civile du Burundi pour le calendrier et les totaux temporels.
 today AS (SELECT (now() AT TIME ZONE 'Africa/Bujumbura')::date AS day)
 SELECT jsonb_build_object(
 -- Retourner la date réelle de calcul pour indiquer la fraîcheur des chiffres.
 'updated_at',now(), 'today',(SELECT day FROM today),
 -- Les douze indicateurs gardent une valeur nulle lorsqu'une catégorie n'est pas autorisée.
 'metrics',jsonb_build_object(
 'members_total',CASE WHEN EXISTS(SELECT 1 FROM public.unit_settings) THEN (SELECT count(*) FROM members) ELSE NULL END,
 'meute',CASE WHEN public.can_access_unit('meute',false) THEN (SELECT count(*) FROM members WHERE unit_code='meute') ELSE NULL END,
 'troupe',CASE WHEN public.can_access_unit('troupe',false) THEN (SELECT count(*) FROM members WHERE unit_code='troupe') ELSE NULL END,
 'grappe',CASE WHEN public.can_access_unit('grappe',false) THEN (SELECT count(*) FROM members WHERE unit_code='grappe') ELSE NULL END,
 'route',CASE WHEN public.can_access_unit('route',false) THEN (SELECT count(*) FROM members WHERE unit_code='route') ELSE NULL END,
 'expenses_total',CASE WHEN public.can_read_finances() THEN (SELECT count(*) FROM expenses) ELSE NULL END,
 -- Les montants restent des chaînes décimales pour préserver la précision des entiers PostgreSQL.
 'approved_amount',CASE WHEN public.can_read_finances() THEN (SELECT coalesce(sum(montant_bif),0)::text FROM expenses WHERE statut='validee') ELSE NULL END,
 'pending_expenses',CASE WHEN public.can_read_finances() THEN (SELECT count(*) FROM expenses WHERE statut='en_attente') ELSE NULL END,
 'pending_amount',CASE WHEN public.can_read_finances() THEN (SELECT coalesce(sum(montant_bif),0)::text FROM expenses WHERE statut='en_attente') ELSE NULL END,
 'ssi_total',CASE WHEN public.can_access_ssi() THEN (SELECT count(*) FROM dossiers) ELSE NULL END,
 'ssi_open',CASE WHEN public.can_access_ssi() THEN (SELECT count(*) FROM dossiers WHERE statut IN ('en_attente','accorde','en_cours')) ELSE NULL END,
 'ssi_closed',CASE WHEN public.can_access_ssi() THEN (SELECT count(*) FROM dossiers WHERE statut='cloture') ELSE NULL END),
 -- Distinguer les demandes que le validateur peut réellement traiter de ses propres demandes.
 'actionable_expenses',CASE WHEN public.can_validate_depense() THEN (SELECT count(*) FROM expenses WHERE statut='en_attente' AND cree_par<>auth.uid()) ELSE NULL END,
 -- Les cartes utilisent les configurations administrées et les effectifs exacts.
 'branches',coalesce((SELECT jsonb_agg(jsonb_build_object(
 'code',s.unit_code,'name',s.name,'branch',s.branch,'subgroup_label',s.subgroup_label,'leader_name',s.leader_name,
 'members',(SELECT count(*) FROM members m WHERE m.unit_code=s.unit_code),
 -- Compter les subdivisions actuellement renseignées, sans prétendre disposer du futur registre structuré.
 'subgroups',(SELECT count(DISTINCT lower(trim(m.subgroup))) FROM members m WHERE m.unit_code=s.unit_code AND trim(m.subgroup)<>''),
 'upcoming',(SELECT count(*) FROM public.unit_activities a WHERE a.unit_code=s.unit_code AND a.status='planifiee' AND a.activity_on>=(SELECT day FROM today)),
 'recent_activity',(SELECT a.titre FROM public.unit_activities a WHERE a.unit_code=s.unit_code AND a.status<>'annulee' ORDER BY a.activity_on DESC,a.id LIMIT 1)
 ) ORDER BY array_position(ARRAY['meute','troupe','grappe','route'],s.unit_code)) FROM public.unit_settings s WHERE public.can_access_unit(s.unit_code,false)),'[]'::jsonb),
 -- Limiter la liste opérationnelle à six activités à venir dans les unités autorisées.
 'activities',coalesce((SELECT jsonb_agg(to_jsonb(a)) FROM (
 SELECT id,unit_code,titre,activity_on,lieu,status FROM public.unit_activities
 WHERE status='planifiee' AND activity_on>=(SELECT day FROM today) AND public.can_access_unit(unit_code,false)
 ORDER BY activity_on,id LIMIT 6) a),'[]'::jsonb)
 )
 WHERE auth.uid() IS NOT NULL
$function$;
-- Interdire tout appel anonyme de la synthèse administrative.
REVOKE EXECUTE ON FUNCTION public.cockpit_snapshot() FROM public, anon;
-- Les utilisateurs connectés consultent uniquement leur propre périmètre RLS.
GRANT EXECUTE ON FUNCTION public.cockpit_snapshot() TO authenticated,service_role;