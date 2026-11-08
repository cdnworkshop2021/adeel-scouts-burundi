CREATE OR REPLACE FUNCTION public.can_submit_depense()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT public.can_read_finances() $$;
DROP POLICY IF EXISTS depenses_read ON public.depenses;
CREATE POLICY depenses_read ON public.depenses FOR SELECT TO authenticated USING (public.can_read_finances());