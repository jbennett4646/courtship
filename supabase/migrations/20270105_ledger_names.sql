-- One last name for the couple, and first names for each of them.
ALTER TABLE public.ledger_entries ADD COLUMN IF NOT EXISTS last_name text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.ledger_couples() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('husband', husband, 'wife', wife, 'last_name', last_name, 'married', to_char(married, 'FMMonth YYYY'),
    'picture', picture, 'glass', glass, 'story', story, 'photo', photo) ORDER BY decided_at), '[]')
  FROM public.ledger_entries WHERE status = 'shown';
$$;

-- Sends a request, or changes one that hasn't been approved.
CREATE OR REPLACE FUNCTION public.send_ledger_entry(husband text, wife text, last_name text, married date, picture text, story text, photo text, wants_help boolean, help_note text, agreed boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_variable
DECLARE
  me uuid := auth.uid();
  his text := btrim(coalesce(husband, ''));
  her text := btrim(coalesce(wife, ''));
  family text := btrim(coalesce(last_name, ''));
  words text := btrim(coalesce(story, ''));
  help text := CASE WHEN wants_help THEN btrim(coalesce(help_note, '')) ELSE '' END;
  before text;
  entry uuid;
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'Please sign in first.';
  ELSIF public.is_blocked(me) THEN
    RAISE EXCEPTION 'Your account is paused.';
  ELSIF his = '' OR her = '' OR family = '' OR char_length(his) > 40 OR char_length(her) > 40 OR char_length(family) > 40 THEN
    RAISE EXCEPTION 'Please add his name, her name and your last name.';
  ELSIF married IS NULL OR married > current_date OR married < date '1950-01-01' THEN
    RAISE EXCEPTION 'Please check the month and year you married.';
  ELSIF words = '' OR char_length(words) > 3000 THEN
    RAISE EXCEPTION 'Please tell your story in up to 3,000 characters.';
  ELSIF char_length(help) > 1000 THEN
    RAISE EXCEPTION 'Please keep your answer under 1,000 characters.';
  ELSIF agreed IS NOT TRUE THEN
    RAISE EXCEPTION 'You both need to agree first.';
  ELSIF photo IS NOT NULL AND photo !~ '^https://[a-z0-9.-]+/storage/v1/object/public/profile-images/ledger/[A-Za-z0-9._-]+$' THEN
    RAISE EXCEPTION 'Please choose your photo again.';
  END IF;

  SELECT e.status INTO before FROM public.ledger_entries e WHERE e.user_id = me FOR UPDATE;
  IF before = 'shown' THEN
    RAISE EXCEPTION 'Your names are already in the Ledger.';
  END IF;
  INSERT INTO public.ledger_entries AS e (user_id, husband, wife, last_name, married, picture, story, photo, wants_help, help_note)
  VALUES (me, his, her, family, date_trunc('month', married)::date, picture, words, photo, coalesce(wants_help, false), help)
  ON CONFLICT (user_id) DO UPDATE SET husband = excluded.husband, wife = excluded.wife, last_name = excluded.last_name, married = excluded.married, picture = excluded.picture,
    story = excluded.story, photo = excluded.photo, wants_help = excluded.wants_help, help_note = excluded.help_note, status = 'waiting', decided_at = NULL
  RETURNING e.id INTO entry;

  IF before IS DISTINCT FROM 'waiting' THEN -- changing a waiting one doesn't send another email
    INSERT INTO public.notices (email, kind, details)
    SELECT u.email, 'ledger', jsonb_build_object('id', entry, 'husband', his, 'wife', her, 'last_name', family)
    FROM public.admins a JOIN auth.users u ON u.id = a.user_id;
    PERFORM public.send_notices_now();
  END IF;
END $$;

-- The version that asked for two full names.
DROP FUNCTION IF EXISTS public.send_ledger_entry(text, text, date, text, text, text, boolean, text, boolean);

NOTIFY pgrst, 'reload schema';
