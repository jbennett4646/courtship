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

-- Each is [the last 7 days, this month, last month, in all], by days in Georgia.
CREATE OR REPLACE FUNCTION public.admin_numbers() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  today timestamp := date_trunc('day', now() AT TIME ZONE 'America/New_York');
  month timestamp := date_trunc('month', today);
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  RETURN (
    WITH things (kind, at, n) AS (
      SELECT 'visits', v.day::timestamp, v.people FROM public.visits v
      UNION ALL SELECT 'joined', u.email_confirmed_at AT TIME ZONE 'America/New_York', 1 FROM auth.users u
        WHERE u.email_confirmed_at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = u.id)
      UNION ALL SELECT 'left', d.left_at AT TIME ZONE 'America/New_York', 1 FROM public.departures d
      UNION ALL SELECT 'interest', g.created_at AT TIME ZONE 'America/New_York', 1 FROM public.gestures g
      UNION ALL SELECT 'accepted', g.answered_at AT TIME ZONE 'America/New_York', 1 FROM public.gestures g
        WHERE g.answered_at IS NOT NULL AND g.status <> 'declined' -- some are closed later
      UNION ALL SELECT 'messages', m.created_at AT TIME ZONE 'America/New_York', 1 FROM public.messages m
      UNION ALL SELECT 'courtships', c.began_at AT TIME ZONE 'America/New_York', 1 FROM public.courtships c WHERE c.began_at IS NOT NULL
      UNION ALL SELECT 'marriages', e.decided_at AT TIME ZONE 'America/New_York', 1 FROM public.ledger_entries e WHERE e.status = 'shown'
    ), counts AS (
      SELECT k.kind, jsonb_build_array(
        coalesce(sum(t.n) FILTER (WHERE t.at >= today - interval '6 days'), 0),
        coalesce(sum(t.n) FILTER (WHERE t.at >= month), 0),
        coalesce(sum(t.n) FILTER (WHERE t.at >= month - interval '1 month' AND t.at < month), 0),
        coalesce(sum(t.n), 0)) AS n
      FROM unnest(ARRAY['visits', 'joined', 'left', 'interest', 'accepted', 'messages', 'courtships', 'marriages']) AS k(kind)
      LEFT JOIN things t ON t.kind = k.kind
      GROUP BY k.kind
    )
    SELECT jsonb_object_agg(c.kind, c.n) || jsonb_build_object('showing', (
      SELECT jsonb_build_object('knight', count(*) FILTER (WHERE p.type = 'knight'), 'lady', count(*) FILTER (WHERE p.type = 'lady'), 'patriarch', count(*) FILTER (WHERE p.type = 'patriarch'))
      FROM public.profiles p WHERE p.complete AND NOT p.founder AND NOT public.is_blocked(p.id)))
    FROM counts c
  );
END $$;

NOTIFY pgrst, 'reload schema';
