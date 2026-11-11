CREATE TABLE public.site_dons (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  actif boolean NOT NULL DEFAULT false,
  titre text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  coordonnees text NOT NULL DEFAULT '',
  whatsapp text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_dons TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_dons TO authenticated;
GRANT ALL ON public.site_dons TO service_role;
ALTER TABLE public.site_dons ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_dons_read ON public.site_dons FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY site_dons_admin_insert ON public.site_dons FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY site_dons_admin_update ON public.site_dons FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.site_dons (id) VALUES (1) ON CONFLICT DO NOTHING;