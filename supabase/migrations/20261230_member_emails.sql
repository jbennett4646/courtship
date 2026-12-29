-- Emails to members about new messages, pledges, favors, blessings, invitations
-- and courtships. Only adds new things: existing tables are untouched.
--
-- Nothing is queued when something happens. Every few minutes the
-- send-member-emails function asks what is still waiting, so anything already
-- read, answered or taken back is never emailed.

CREATE TABLE IF NOT EXISTS public.email_choices (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  messages boolean NOT NULL DEFAULT true,
  interest boolean NOT NULL DEFAULT true -- pledges, favors, blessings, invitations, courtships
);
ALTER TABLE public.email_choices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_choices FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.email_choices TO authenticated;

DO $$ BEGIN
  CREATE POLICY "Your own email choices" ON public.email_choices
    FOR ALL TO authenticated
    USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- What has been sent, so nothing is sent twice. Members can't see it.
CREATE TABLE IF NOT EXISTS public.email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  other_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS email_log_lookup_idx ON public.email_log (user_id, other_id, kind, sent_at);
CREATE INDEX IF NOT EXISTS email_log_other_idx ON public.email_log (other_id);
ALTER TABLE public.email_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_log FROM PUBLIC, anon, authenticated;

-- Marks up to 50 emails as sent and hands them over. If sending then fails,
-- release_emails puts them back.
CREATE OR REPLACE FUNCTION public.claim_emails()
RETURNS TABLE (id uuid, email text, kind text, other_id uuid, other_type text, first_name text, last_name text, reasons text[])
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_column
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('claim_emails', 0));
  RETURN QUERY
  WITH waiting AS (
    -- One per conversation until it has been read.
    SELECT m.recipient_id AS user_id, m.sender_id AS other_id, 'message' AS kind,
           min(m.created_at) AS since, max(m.created_at) AS latest, '{}'::text[] AS reasons, interval '1 hour' AS gap
    FROM public.messages m
    WHERE m.read_at IS NULL AND NOT m.deleted_by_recipient
    GROUP BY m.recipient_id, m.sender_id
    UNION ALL
    SELECT g.recipient_id, g.sender_id, g.kind, g.created_at, g.created_at, g.reasons, interval '1 day'
    FROM public.gestures g WHERE g.status = 'waiting'
    UNION ALL
    SELECT g.sender_id, g.recipient_id, g.kind || '_accepted', g.answered_at, g.answered_at, '{}', interval '1 day'
    FROM public.gestures g WHERE g.status = 'accepted' AND g.unseen_by = g.sender_id
    UNION ALL
    SELECT c.partner_id, c.proposer_id, 'courtship_asked', c.created_at, c.created_at, '{}', interval '1 day'
    FROM public.courtships c WHERE c.status = 'proposed'
    UNION ALL
    SELECT c.proposer_id, c.partner_id, 'courtship_began', c.began_at, c.began_at, '{}', interval '1 day'
    FROM public.courtships c WHERE c.status = 'active' AND c.unseen_by = c.proposer_id
  ), due AS (
    SELECT w.*, u.email::text AS email, p.type::text AS other_type, p.first_name::text AS first_name, p.last_name::text AS last_name
    FROM waiting w
    JOIN auth.users u ON u.id = w.user_id AND u.email_confirmed_at IS NOT NULL
    JOIN public.profiles p ON p.id = w.other_id
    JOIN public.profiles me ON me.id = w.user_id
    LEFT JOIN public.email_choices c ON c.user_id = w.user_id
    WHERE w.since < now() - interval '10 minutes'
      AND w.latest > now() - interval '2 days'
      AND NOT public.is_closed(w.user_id, w.other_id)
      AND CASE WHEN w.kind = 'message' THEN coalesce(c.messages, true) ELSE coalesce(c.interest, true) END
      AND NOT EXISTS (
        SELECT 1 FROM public.email_log l
        WHERE l.user_id = w.user_id AND l.other_id = w.other_id AND l.kind = w.kind
          AND (l.sent_at >= w.since OR l.sent_at > now() - w.gap)
      )
    ORDER BY w.since
    LIMIT 50
  ), logged AS (
    INSERT INTO public.email_log AS l (user_id, other_id, kind)
    SELECT d.user_id, d.other_id, d.kind FROM due d
    RETURNING l.id, l.user_id, l.other_id, l.kind
  )
  SELECT l.id, d.email, d.kind, d.other_id, d.other_type, d.first_name, d.last_name, d.reasons
  FROM logged l JOIN due d ON d.user_id = l.user_id AND d.other_id = l.other_id AND d.kind = l.kind;
END $$;

CREATE OR REPLACE FUNCTION public.release_emails(ids uuid[]) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  DELETE FROM public.email_log WHERE id = ANY (ids);
$$;

REVOKE ALL ON FUNCTION public.claim_emails(), public.release_emails(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_emails(), public.release_emails(uuid[]) TO service_role;

NOTIFY pgrst, 'reload schema';
