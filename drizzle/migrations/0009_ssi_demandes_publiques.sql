CREATE TABLE public.ssi_public_rate_limits (cle text PRIMARY KEY, debut timestamptz NOT NULL DEFAULT now(), nombre integer NOT NULL DEFAULT 1);
GRANT ALL ON public.ssi_public_rate_limits TO service_role;
ALTER TABLE public.ssi_public_rate_limits ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.ssi_public_rate_limit(_cle text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE n integer; BEGIN INSERT INTO public.ssi_public_rate_limits(cle) VALUES(_cle) ON CONFLICT(cle) DO UPDATE SET nombre=CASE WHEN ssi_public_rate_limits.debut < now()-interval '1 hour' THEN 1 ELSE ssi_public_rate_limits.nombre+1 END, debut=CASE WHEN ssi_public_rate_limits.debut < now()-interval '1 hour' THEN now() ELSE ssi_public_rate_limits.debut END RETURNING nombre INTO n; RETURN n<=5; END $$;
REVOKE ALL ON FUNCTION public.ssi_public_rate_limit(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ssi_public_rate_limit(text) TO service_role;
CREATE FUNCTION public.ssi_public_campaigns() RETURNS TABLE(id uuid,titre text,fermeture date) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT id,titre,fermeture FROM public.ssi_campagnes WHERE externe AND ouverture <= (now() AT TIME ZONE 'Africa/Bujumbura')::date AND fermeture >= (now() AT TIME ZONE 'Africa/Bujumbura')::date ORDER BY ouverture $$;
REVOKE ALL ON FUNCTION public.ssi_public_campaigns() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ssi_public_campaigns() TO anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.ssi_dossier_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF TG_OP='INSERT' AND auth.role()='service_role' AND current_setting('app.ssi_public_submit',true)='on' THEN
 IF NEW.statut<>'en_attente' OR NEW.source_dossier IS NOT NULL OR NEW.matricule IS NOT NULL OR NEW.avis<>'' OR NOT EXISTS(SELECT 1 FROM public.ssi_campagnes WHERE id=NEW.campagne_id AND externe AND ouverture<=(now() AT TIME ZONE 'Africa/Bujumbura')::date AND fermeture>=(now() AT TIME ZONE 'Africa/Bujumbura')::date) THEN RAISE EXCEPTION 'Campagne publique fermée'; END IF;
 IF cardinality(NEW.pieces)<1 OR EXISTS(SELECT 1 FROM unnest(NEW.pieces) p WHERE p NOT LIKE 'public/%' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='ssi-justificatifs' AND name=p)) THEN RAISE EXCEPTION 'Justificatifs requis'; END IF;
 RETURN NEW;
END IF;
IF NOT public.can_access_ssi() THEN RAISE EXCEPTION 'Accès SSI refusé'; END IF;
IF NEW.statut<>'en_attente' AND length(trim(NEW.avis))=0 THEN RAISE EXCEPTION 'Avis motivé obligatoire'; END IF;
IF TG_OP='UPDATE' AND (NEW.pieces IS DISTINCT FROM OLD.pieces OR NEW.campagne_id<>OLD.campagne_id OR NEW.source_dossier IS DISTINCT FROM OLD.source_dossier OR NEW.created_by<>OLD.created_by) THEN RAISE EXCEPTION 'Pièces et origine non modifiables'; END IF;
IF TG_OP='INSERT' THEN NEW.created_by:=auth.uid(); IF NEW.source_dossier IS NULL THEN IF EXISTS(SELECT 1 FROM unnest(NEW.pieces) p WHERE NOT EXISTS(SELECT 1 FROM storage.objects o WHERE o.bucket_id='ssi-justificatifs' AND o.name=p AND split_part(o.name,'/',1)=auth.uid()::text)) THEN RAISE EXCEPTION 'Justificatifs privés requis'; END IF; ELSE IF NOT EXISTS(SELECT 1 FROM public.ssi_dossiers d JOIN public.ssi_campagnes src ON src.id=d.campagne_id JOIN public.ssi_campagnes dst ON dst.id=NEW.campagne_id WHERE d.id=NEW.source_dossier AND d.statut IN ('accorde','en_cours','cloture') AND src.evenement='ramadan' AND dst.evenement='eid' AND dst.source_ramadan=src.id AND d.pieces=NEW.pieces AND d.nom=NEW.nom AND d.contact=NEW.contact AND d.matricule IS NOT DISTINCT FROM NEW.matricule) THEN RAISE EXCEPTION 'Reconduction non autorisée'; END IF; END IF; END IF; RETURN NEW; END $$;
CREATE FUNCTION public.ssi_submit_public(_campagne uuid,_nom text,_contact text,_motif text,_pieces text[]) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE result uuid; BEGIN
IF length(trim(_nom)) NOT BETWEEN 1 AND 150 OR length(trim(_contact)) NOT BETWEEN 1 AND 150 OR length(trim(_motif)) NOT BETWEEN 1 AND 4000 OR cardinality(_pieces) NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'Données invalides'; END IF;
PERFORM set_config('app.ssi_public_submit','on',true);
INSERT INTO public.ssi_dossiers(campagne_id,nom,contact,motif,pieces,created_by) VALUES(_campagne,trim(_nom),trim(_contact),trim(_motif),_pieces,'00000000-0000-0000-0000-000000000000') RETURNING id INTO result;
PERFORM set_config('app.ssi_public_submit','off',true); RETURN result; END $$;
REVOKE ALL ON FUNCTION public.ssi_submit_public(uuid,text,text,text,text[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ssi_submit_public(uuid,text,text,text,text[]) TO service_role;