-- The founder edits his own page. Whether it's shown, and its photo, stay as they are.
CREATE OR REPLACE FUNCTION public.save_founder_page(title text, lead text, band text, sections jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_variable
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  ELSIF btrim(coalesce(title, '')) = '' OR btrim(coalesce(lead, '')) = '' THEN
    RAISE EXCEPTION 'Your page needs a greeting and an introduction.';
  ELSIF jsonb_typeof(sections) IS DISTINCT FROM 'array' OR char_length(sections::text) > 60000 OR EXISTS (
    SELECT 1 FROM jsonb_array_elements(sections) s
    WHERE btrim(coalesce(s->>'heading', '')) = '' OR jsonb_typeof(s->'paragraphs') IS DISTINCT FROM 'array' OR jsonb_array_length(s->'paragraphs') = 0
  ) THEN
    RAISE EXCEPTION 'Every part needs a heading and some words.';
  END IF;
  UPDATE public.owner_pages o
  SET content = o.content || jsonb_build_object('title', btrim(title), 'lead', btrim(lead), 'band', btrim(coalesce(band, '')), 'sections', sections)
  WHERE o.name = 'founder';
END $$;

NOTIFY pgrst, 'reload schema';
