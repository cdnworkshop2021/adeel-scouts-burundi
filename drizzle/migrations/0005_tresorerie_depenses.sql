CREATE TABLE public.depenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  motif text NOT NULL,
  description text NOT NULL DEFAULT '',
  montant_bif bigint NOT NULL CHECK (montant_bif > 0),
  depense_le date NOT NULL DEFAULT CURRENT_DATE,
  unit_code text,
  justificatif text NOT NULL DEFAULT '',
  statut text NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente','validee','rejetee')),
  cree_par uuid NOT NULL DEFAULT auth.uid(),
  cree_le timestamptz NOT NULL DEFAULT now(),
  valide_par uuid,
  valide_le timestamptz,
  commentaire_validation text NOT NULL DEFAULT ''
);
GRANT SELECT, INSERT, UPDATE ON public.depenses TO authenticated;
GRANT ALL ON public.depenses TO service_role;
ALTER TABLE public.depenses ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_validate_depense() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(),'tresorier') OR public.has_role(auth.uid(),'cde')
$$;
CREATE OR REPLACE FUNCTION public.can_read_finances() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'chef_groupe') OR public.has_role(auth.uid(),'maitre') OR public.has_role(auth.uid(),'cde') OR public.has_role(auth.uid(),'tresorier')
$$;
CREATE OR REPLACE FUNCTION public.can_submit_depense() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.can_read_finances() OR public.has_role(auth.uid(),'responsable_unite')
$$;

CREATE OR REPLACE FUNCTION public.depenses_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.cree_par := auth.uid(); NEW.cree_le := now(); NEW.statut := 'en_attente';
    NEW.valide_par := NULL; NEW.valide_le := NULL; NEW.commentaire_validation := '';
    RETURN NEW;
  END IF;
  IF OLD.statut <> 'en_attente' THEN RAISE EXCEPTION 'Dépense déjà traitée'; END IF;
  IF NEW.statut = 'en_attente' THEN
    IF auth.uid() <> OLD.cree_par THEN RAISE EXCEPTION 'Seul l''auteur peut modifier une demande en attente'; END IF;
    NEW.cree_par := OLD.cree_par; NEW.cree_le := OLD.cree_le; NEW.valide_par := NULL; NEW.valide_le := NULL;
    RETURN NEW;
  END IF;
  IF NOT public.can_validate_depense() THEN RAISE EXCEPTION 'Validation réservée au Trésorier ou au CDE'; END IF;
  IF auth.uid() = OLD.cree_par THEN RAISE EXCEPTION 'L''auteur d''une dépense ne peut pas la valider'; END IF;
  NEW.motif := OLD.motif; NEW.description := OLD.description; NEW.montant_bif := OLD.montant_bif;
  NEW.depense_le := OLD.depense_le; NEW.unit_code := OLD.unit_code; NEW.justificatif := OLD.justificatif;
  NEW.cree_par := OLD.cree_par; NEW.cree_le := OLD.cree_le;
  NEW.valide_par := auth.uid(); NEW.valide_le := now();
  RETURN NEW;
END $$;
CREATE TRIGGER depenses_guard BEFORE INSERT OR UPDATE ON public.depenses FOR EACH ROW EXECUTE FUNCTION public.depenses_guard();

CREATE POLICY depenses_read ON public.depenses FOR SELECT TO authenticated USING (public.can_read_finances() OR cree_par = auth.uid());
CREATE POLICY depenses_insert ON public.depenses FOR INSERT TO authenticated WITH CHECK (public.can_submit_depense());
CREATE POLICY depenses_update ON public.depenses FOR UPDATE TO authenticated USING (statut = 'en_attente' AND (cree_par = auth.uid() OR public.can_validate_depense())) WITH CHECK (true);
CREATE INDEX depenses_statut_idx ON public.depenses (statut, depense_le DESC);