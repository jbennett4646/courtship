-- More numbers for the owner's desk.

-- How many people came each day. Nothing about who they were.
CREATE TABLE IF NOT EXISTS public.visits (
  day date PRIMARY KEY,
  people integer NOT NULL DEFAULT 0
);
-- One row when a member deletes their own account. Nothing about who it was.
CREATE TABLE IF NOT EXISTS public.departures (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  left_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY; -- no policies on either: only the functions below
ALTER TABLE public.departures ENABLE ROW LEVEL SECURITY;

-- The site calls this once a day from each browser. The owner isn't counted.
CREATE OR REPLACE FUNCTION public.count_visit() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO public.visits AS v (day, people)
  SELECT (now() AT TIME ZONE 'America/New_York')::date, 1 WHERE NOT coalesce(public.is_admin(), false)
  ON CONFLICT (day) DO UPDATE SET people = v.people + 1;
$$;

-- Each is [the last 7 days, in all].
CREATE OR REPLACE FUNCTION public.admin_numbers() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  week timestamptz := now() - interval '7 days';
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'visits', (SELECT jsonb_build_array(coalesce(sum(v.people) FILTER (WHERE v.day > (now() AT TIME ZONE 'America/New_York')::date - 7), 0), coalesce(sum(v.people), 0)) FROM public.visits v),
    'joined', (SELECT jsonb_build_array(count(*) FILTER (WHERE u.email_confirmed_at > week), count(*)) FROM auth.users u
      WHERE u.email_confirmed_at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = u.id)),
    'left', (SELECT jsonb_build_array(count(*) FILTER (WHERE d.left_at > week), count(*)) FROM public.departures d),
    'messages', (SELECT jsonb_build_array(count(*) FILTER (WHERE m.created_at > week), count(*)) FROM public.messages m),
    'interest', (SELECT jsonb_build_array(count(*) FILTER (WHERE g.created_at > week), count(*)) FROM public.gestures g),
    'accepted', (SELECT jsonb_build_array(count(*) FILTER (WHERE g.answered_at > week), count(*)) FROM public.gestures g WHERE g.answered_at IS NOT NULL AND g.status <> 'declined'), -- some are closed later
    'courtships', (SELECT jsonb_build_array(count(*) FILTER (WHERE c.began_at > week), count(*)) FROM public.courtships c WHERE c.began_at IS NOT NULL),
    'marriages', (SELECT jsonb_build_array(count(*) FILTER (WHERE e.decided_at > week), count(*)) FROM public.ledger_entries e WHERE e.status = 'shown'),
    'showing', (SELECT jsonb_build_object('knight', count(*) FILTER (WHERE p.type = 'knight'), 'lady', count(*) FILTER (WHERE p.type = 'lady'), 'patriarch', count(*) FILTER (WHERE p.type = 'patriarch'))
      FROM public.profiles p WHERE p.complete AND NOT p.founder AND NOT public.is_blocked(p.id))
  );
END $$;

NOTIFY pgrst, 'reload schema';
