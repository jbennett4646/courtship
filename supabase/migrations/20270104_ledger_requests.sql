-- Couples ask to join the Marriage Ledger on the site. Nothing shows until the
-- owner approves it.
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL, -- the pane outlives the account
  wife text NOT NULL,
  husband text NOT NULL,
  married date NOT NULL, -- the first of the month
  picture text NOT NULL CHECK (picture IN ('rings', 'castle', 'heart', 'tree', 'cross')),
  glass text NOT NULL DEFAULT 'rose' CHECK (glass IN ('rose', 'blue', 'gold', 'green')),
  story text NOT NULL,
  photo text,
  wants_help boolean NOT NULL DEFAULT false, -- private, like help_note
  help_note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'shown', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY; -- no policies: only the functions below

-- What everyone sees.
CREATE OR REPLACE FUNCTION public.ledger_couples() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('wife', wife, 'husband', husband, 'married', to_char(married, 'FMMonth YYYY'),
    'picture', picture, 'glass', glass, 'story', story, 'photo', photo) ORDER BY decided_at), '[]')
  FROM public.ledger_entries WHERE status = 'shown';
$$;

CREATE OR REPLACE FUNCTION public.my_ledger_entry() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT to_jsonb(e) FROM public.ledger_entries e WHERE e.user_id = auth.uid();
$$;

-- Sends a request, or changes one that hasn't been approved.
CREATE OR REPLACE FUNCTION public.send_ledger_entry(wife text, husband text, married date, picture text, story text, photo text, wants_help boolean, help_note text, agreed boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_variable
DECLARE
  me uuid := auth.uid();
  her text := btrim(coalesce(wife, ''));
  his text := btrim(coalesce(husband, ''));
  words text := btrim(coalesce(story, ''));
  help text := CASE WHEN wants_help THEN btrim(coalesce(help_note, '')) ELSE '' END;
  before text;
  entry uuid;
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'Please sign in first.';
  ELSIF public.is_blocked(me) THEN
    RAISE EXCEPTION 'Your account is paused.';
  ELSIF her = '' OR his = '' OR char_length(her) > 60 OR char_length(his) > 60 THEN
    RAISE EXCEPTION 'Please add both of your names.';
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
  INSERT INTO public.ledger_entries AS e (user_id, wife, husband, married, picture, story, photo, wants_help, help_note)
  VALUES (me, her, his, date_trunc('month', married)::date, picture, words, photo, coalesce(wants_help, false), help)
  ON CONFLICT (user_id) DO UPDATE SET wife = excluded.wife, husband = excluded.husband, married = excluded.married, picture = excluded.picture,
    story = excluded.story, photo = excluded.photo, wants_help = excluded.wants_help, help_note = excluded.help_note, status = 'waiting', decided_at = NULL
  RETURNING e.id INTO entry;

  IF before IS DISTINCT FROM 'waiting' THEN -- changing a waiting one doesn't send another email
    INSERT INTO public.notices (email, kind, details)
    SELECT u.email, 'ledger', jsonb_build_object('id', entry, 'wife', her, 'husband', his)
    FROM public.admins a JOIN auth.users u ON u.id = a.user_id;
    PERFORM public.send_notices_now();
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.admin_ledger() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  RETURN (
    SELECT coalesce(jsonb_agg(to_jsonb(e) || jsonb_build_object(
      'email', (SELECT u.email FROM auth.users u WHERE u.id = e.user_id),
      'member', (SELECT concat_ws(' ', p.first_name, p.last_name) FROM public.profiles p WHERE p.id = e.user_id),
      -- Helps the owner see that they really met here.
      'courted', (SELECT jsonb_agg(concat_ws(' ', p.first_name, p.last_name)) FROM public.courtships c
        JOIN public.profiles p ON p.id = CASE WHEN c.proposer_id = e.user_id THEN c.partner_id ELSE c.proposer_id END
        WHERE e.user_id IN (c.proposer_id, c.partner_id) AND c.status IN ('active', 'ended'))
    ) ORDER BY (e.status = 'waiting') DESC, e.created_at DESC), '[]')
    FROM public.ledger_entries e
  );
END $$;

CREATE OR REPLACE FUNCTION public.admin_open_ledger() RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE WHEN public.is_admin() THEN (SELECT count(*)::integer FROM public.ledger_entries WHERE status = 'waiting') END;
$$;

CREATE OR REPLACE FUNCTION public.decide_ledger(entry uuid, decision text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE e public.ledger_entries;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  IF decision IS NULL OR decision NOT IN ('shown', 'declined') THEN
    RAISE EXCEPTION 'Choose what to do.';
  END IF;
  SELECT * INTO e FROM public.ledger_entries l WHERE l.id = entry FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'That request can''t be found.';
  ELSIF e.status = decision THEN
    RETURN;
  END IF;
  UPDATE public.ledger_entries l SET status = decision, decided_at = now(),
    glass = CASE WHEN decision = 'shown' THEN (ARRAY['rose', 'blue', 'gold', 'green'])[1 + (SELECT count(*) FROM public.ledger_entries s WHERE s.status = 'shown') % 4] ELSE l.glass END
  WHERE l.id = entry;
  -- Taking down a pane that was showing is usually at their request, so no email.
  IF e.status <> 'shown' THEN
    INSERT INTO public.notices (email, kind) SELECT u.email, 'ledger_' || decision FROM auth.users u WHERE u.id = e.user_id;
    PERFORM public.send_notices_now();
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
