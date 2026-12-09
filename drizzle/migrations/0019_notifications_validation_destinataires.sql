-- Refuser réellement une notification sans destinataire, même si sa provenance est nulle.
ALTER TABLE public.notifications DROP CONSTRAINT notifications_destinataire_requis;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_destinataire_requis CHECK (tous OR cardinality(roles_cibles)>0 OR coalesce(regle_code='ssi',false));