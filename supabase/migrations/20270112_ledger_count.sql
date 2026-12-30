-- Marriages: every couple who has told us, unless the owner turned them down.
-- Ledger: the ones showing in the Marriage Ledger now.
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
      UNION ALL SELECT 'marriages', e.created_at AT TIME ZONE 'America/New_York', 1 FROM public.ledger_entries e WHERE e.status IN ('waiting', 'shown')
      UNION ALL SELECT 'ledger', e.decided_at AT TIME ZONE 'America/New_York', 1 FROM public.ledger_entries e WHERE e.status = 'shown'
    ), counts AS (
      SELECT k.kind, jsonb_build_array(
        coalesce(sum(t.n) FILTER (WHERE t.at >= today - interval '6 days'), 0),
        coalesce(sum(t.n) FILTER (WHERE t.at >= month), 0),
        coalesce(sum(t.n) FILTER (WHERE t.at >= month - interval '1 month' AND t.at < month), 0),
        coalesce(sum(t.n), 0)) AS n
      FROM unnest(ARRAY['visits', 'joined', 'left', 'interest', 'accepted', 'messages', 'courtships', 'marriages', 'ledger']) AS k(kind)
      LEFT JOIN things t ON t.kind = k.kind
      GROUP BY k.kind
    )
    SELECT jsonb_object_agg(c.kind, c.n) || jsonb_build_object('showing', (
      SELECT jsonb_build_object('knight', count(*) FILTER (WHERE p.type = 'knight'), 'lady', count(*) FILTER (WHERE p.type = 'lady'), 'patriarch', count(*) FILTER (WHERE p.type = 'patriarch'))
      FROM public.profiles p WHERE p.complete AND NOT p.founder AND NOT public.is_blocked(p.id) AND NOT public.is_courting(p.id)))
    FROM counts c
  );
END $$;

NOTIFY pgrst, 'reload schema';
