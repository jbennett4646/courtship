-- A couple in a courtship leaves Browse (see profiles.tsx), and their other
-- conversations rest until it ends. Nothing is deleted.

-- Whether a courtship with someone else keeps the signed-in person and this one
-- from writing. A knight in a courtship can still write to a patriarch, who may
-- be her father, unless that patriarch's own daughter is the one being courted.
CREATE OR REPLACE FUNCTION public.is_resting(other_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT NOT EXISTS (
      SELECT 1 FROM public.courtships c WHERE c.status = 'active' AND (c.proposer_id, c.partner_id) IN ((auth.uid(), other_id), (other_id, auth.uid()))
    ) AND EXISTS (
      SELECT 1 FROM public.profiles me, public.profiles other
      WHERE me.id = auth.uid() AND other.id = other_id AND (
        (public.is_courting(me.id) AND NOT (me.type = 'knight' AND other.type = 'patriarch'))
        OR (public.is_courting(other.id) AND NOT (other.type = 'knight' AND me.type = 'patriarch'))
      )
    );
$$;

-- Everyone the signed-in person has a resting conversation with.
CREATE OR REPLACE FUNCTION public.resting_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT DISTINCT o.id FROM public.gestures g
  CROSS JOIN LATERAL (SELECT CASE WHEN g.sender_id = auth.uid() THEN g.recipient_id ELSE g.sender_id END AS id) o
  WHERE g.status = 'accepted' AND auth.uid() IN (g.sender_id, g.recipient_id) AND public.is_resting(o.id);
$$;

CREATE OR REPLACE FUNCTION public.may_write(other_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT NOT public.is_closed(auth.uid(), other_id)
    AND NOT public.is_blocked(auth.uid()) AND NOT public.is_blocked(other_id)
    AND NOT public.is_resting(other_id)
    AND EXISTS (
      SELECT 1 FROM public.gestures
      WHERE status = 'accepted'
        AND (sender_id, recipient_id) IN ((auth.uid(), other_id), (other_id, auth.uid()))
    );
$$;

-- The same as before, but a resting conversation can be closed for good too.
CREATE OR REPLACE FUNCTION public.close_conversation(with_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid();
BEGIN
  PERFORM public.courtship_lock(me, with_id);
  IF public.is_closed(me, with_id) THEN
    RETURN;
  END IF;
  IF NOT public.may_write(with_id) AND NOT EXISTS (SELECT 1 FROM public.resting_ids() r(id) WHERE r.id = with_id) THEN
    RAISE EXCEPTION 'There is no conversation to close.';
  END IF;
  INSERT INTO public.closed_conversations (closer_id, other_id) VALUES (me, with_id);
  UPDATE public.courtships SET status = 'ended', ended_at = now(), ended_by = me, unseen_by = with_id
  WHERE status = 'active' AND (proposer_id, partner_id) IN ((me, with_id), (with_id, me));
  UPDATE public.courtships SET status = 'closed', unseen_by = NULL
  WHERE status = 'proposed' AND (proposer_id, partner_id) IN ((me, with_id), (with_id, me));
  UPDATE public.messages SET read_at = now()
  WHERE recipient_id = me AND sender_id = with_id AND read_at IS NULL;
END $$;

-- The desk's "profiles showing now" leaves couples out as well.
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
      FROM public.profiles p WHERE p.complete AND NOT p.founder AND NOT public.is_blocked(p.id) AND NOT public.is_courting(p.id)))
    FROM counts c
  );
END $$;

NOTIFY pgrst, 'reload schema';
