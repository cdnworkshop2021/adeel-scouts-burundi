CREATE TABLE public.site_parametres_globaux (
 id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
 adresse text NOT NULL DEFAULT '',
 telephone text NOT NULL DEFAULT '',
 whatsapp text NOT NULL DEFAULT '',
 email text NOT NULL DEFAULT '',
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_parametres_globaux TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_parametres_globaux TO authenticated;
GRANT ALL ON public.site_parametres_globaux TO service_role;
ALTER TABLE public.site_parametres_globaux ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_settings_read ON public.site_parametres_globaux FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY site_settings_insert ON public.site_parametres_globaux FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY site_settings_update ON public.site_parametres_globaux FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.site_parametres_globaux (id, email) VALUES (1, 'contact.adeelscouts@gmail.com');