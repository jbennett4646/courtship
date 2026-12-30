-- Pages the owner writes and switches on when ready. Their words and photo are
-- kept here, not in the code, so that nothing can be read while a page is off.
CREATE TABLE IF NOT EXISTS public.owner_pages (
  name text PRIMARY KEY,
  shown boolean NOT NULL DEFAULT false,
  content jsonb NOT NULL DEFAULT '{}'
);
ALTER TABLE public.owner_pages ENABLE ROW LEVEL SECURITY; -- no policies: only the functions below

-- The page if it is on, or if the owner is asking. Otherwise nothing at all.
CREATE OR REPLACE FUNCTION public.owner_page(page text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT o.content || jsonb_build_object('shown', o.shown)
    || CASE WHEN o.name = 'founder' THEN jsonb_build_object('photo', (SELECT p.profile_image FROM public.profiles p WHERE p.founder LIMIT 1)) ELSE '{}' END
  FROM public.owner_pages o
  WHERE o.name = page AND (o.shown OR EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = auth.uid()));
$$;

-- For the links at the bottom of the site.
CREATE OR REPLACE FUNCTION public.shown_pages() RETURNS SETOF text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT name FROM public.owner_pages WHERE shown;
$$;

CREATE OR REPLACE FUNCTION public.show_page(page text, show boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  -- Any other page is still a draft.
  IF page IS DISTINCT FROM 'founder' THEN
    RAISE EXCEPTION 'This page isn''t ready to be shown.';
  END IF;
  UPDATE public.owner_pages SET shown = coalesce(show, false) WHERE name = page;
END $$;

NOTIFY pgrst, 'reload schema';
