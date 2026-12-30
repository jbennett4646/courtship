-- The founder can take his own profile off Browse. Nobody else can hide this way.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS hidden boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.mark_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  NEW.founder := EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = NEW.id AND a.founder);
  NEW.hidden := NEW.founder AND coalesce(NEW.hidden, false);
  NEW.complete := cardinality(public.unanswered(to_jsonb(NEW))) = 0;
  RETURN NEW;
END $$;

DO $$ BEGIN
  CREATE POLICY "Hide the founder when he chooses" ON public.profiles AS RESTRICTIVE
    FOR SELECT TO authenticated
    USING (NOT hidden OR id = (SELECT auth.uid()));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

NOTIFY pgrst, 'reload schema';
