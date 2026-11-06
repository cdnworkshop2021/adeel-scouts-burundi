CREATE TABLE public.site_textes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titre text NOT NULL CHECK (char_length(titre) BETWEEN 1 AND 150),
  contenu text NOT NULL DEFAULT '',
  ordre int NOT NULL DEFAULT 0,
  visible boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_textes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_textes TO authenticated;
GRANT ALL ON public.site_textes TO service_role;
ALTER TABLE public.site_textes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Gestion admin" ON public.site_textes FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'chef_groupe')) WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'chef_groupe'));

ALTER TABLE public.articles ADD COLUMN resume text NOT NULL DEFAULT '';
DO $$ DECLARE t text; BEGIN
FOREACH t IN ARRAY ARRAY['articles','galerie','historique','site_personnes'] LOOP
  EXECUTE format('ALTER TABLE public.%I ADD COLUMN visible boolean NOT NULL DEFAULT true', t);
  EXECUTE format('ALTER TABLE public.%I ADD COLUMN deleted_at timestamptz', t);
  EXECUTE format('DROP POLICY "Lecture publique" ON public.%I', t);
END LOOP;
FOREACH t IN ARRAY ARRAY['articles','galerie','historique','site_personnes','site_textes'] LOOP
  EXECUTE format('CREATE POLICY "Lecture publique visible" ON public.%I FOR SELECT TO anon, authenticated USING (visible AND deleted_at IS NULL)', t);
END LOOP; END $$;

CREATE FUNCTION public.purge_corbeille() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'chef_groupe')) THEN RETURN; END IF;
  DELETE FROM public.site_textes WHERE deleted_at < now() - interval '30 days';
  DELETE FROM public.articles WHERE deleted_at < now() - interval '30 days';
  DELETE FROM public.galerie WHERE deleted_at < now() - interval '30 days';
  DELETE FROM public.historique WHERE deleted_at < now() - interval '30 days';
  DELETE FROM public.site_personnes WHERE deleted_at < now() - interval '30 days';
END $$;
REVOKE ALL ON FUNCTION public.purge_corbeille() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purge_corbeille() TO authenticated;