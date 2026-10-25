CREATE TABLE public.site_personnes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  categorie text NOT NULL CHECK (categorie IN ('fondateur','maitrise','comite')),
  nom text NOT NULL,
  fonction text NOT NULL DEFAULT '',
  biographie text NOT NULL DEFAULT '',
  photo_url text,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.historique (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  annee text NOT NULL,
  titre text NOT NULL,
  texte text NOT NULL DEFAULT '',
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titre text NOT NULL,
  contenu text NOT NULL DEFAULT '',
  image_url text,
  publie_le timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.galerie (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legende text NOT NULL DEFAULT '',
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
DO $$ DECLARE t text; BEGIN
FOREACH t IN ARRAY ARRAY['site_personnes','historique','articles','galerie'] LOOP
  EXECUTE format('GRANT SELECT ON public.%I TO anon', t);
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
  EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  EXECUTE format('CREATE POLICY "Lecture publique" ON public.%I FOR SELECT TO anon, authenticated USING (true)', t);
  EXECUTE format('CREATE POLICY "Gestion admin" ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(),''admin'') OR public.has_role(auth.uid(),''chef_groupe'')) WITH CHECK (public.has_role(auth.uid(),''admin'') OR public.has_role(auth.uid(),''chef_groupe''))', t);
END LOOP; END $$;
CREATE POLICY "Lecture publique medias" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'site-media');
CREATE POLICY "Admin envoie medias" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'site-media' AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'chef_groupe')));
CREATE POLICY "Admin supprime medias" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'site-media' AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'chef_groupe')));