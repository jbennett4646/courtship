-- Reports: any member can report another; only the owner reviews them and
-- decides whether to warn, pause or ban. Nobody is ever blocked automatically.

CREATE TABLE IF NOT EXISTS public.admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
INSERT INTO public.admins SELECT id FROM auth.users WHERE email = 'jbennett4646@gmail.com' ON CONFLICT DO NOTHING;

-- Kept by sign-in, not by profile, so deleting a profile doesn't clear it.
CREATE TABLE IF NOT EXISTS public.standing (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  state text NOT NULL DEFAULT 'good' CHECK (state IN ('good', 'paused', 'banned')),
  warning text,          -- shown on the site until they tap "I understand"
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reported_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (reason IN ('inappropriate', 'dishonest', 'money', 'harassment', 'other')),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 1000),
  evidence jsonb NOT NULL, -- as things stood when it was sent, in case they change it
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'dismissed', 'warned', 'paused', 'banned')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS reports_reported_idx ON public.reports (reported_id);
CREATE INDEX IF NOT EXISTS reports_reporter_idx ON public.reports (reporter_id);

CREATE TABLE IF NOT EXISTS public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  kind text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);

ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.standing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admins, public.standing, public.reports, public.notices FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_blocked(who uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.standing WHERE user_id = who AND state <> 'good');
$$;

CREATE OR REPLACE FUNCTION public.blocked_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT user_id FROM public.standing WHERE state <> 'good';
$$;

-- Paused and banned members disappear for everyone but themselves.
DO $$ BEGIN
  CREATE POLICY "Hide paused and banned members" ON public.profiles AS RESTRICTIVE
    FOR SELECT TO authenticated
    USING (id = (SELECT auth.uid()) OR NOT (id = ANY (ARRAY(SELECT public.blocked_ids()))));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.may_write(other_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT NOT public.is_closed(auth.uid(), other_id)
    AND NOT public.is_blocked(auth.uid()) AND NOT public.is_blocked(other_id)
    AND EXISTS (
      SELECT 1 FROM public.gestures
      WHERE status = 'accepted'
        AND (sender_id, recipient_id) IN ((auth.uid(), other_id), (other_id, auth.uid()))
    );
$$;

-- No new pledges, answers or courtships with someone paused or banned.
CREATE OR REPLACE FUNCTION public.guard_standing() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  a uuid := coalesce(to_jsonb(NEW)->>'sender_id', to_jsonb(NEW)->>'proposer_id')::uuid;
  b uuid := coalesce(to_jsonb(NEW)->>'recipient_id', to_jsonb(NEW)->>'partner_id')::uuid;
BEGIN
  IF NEW.status IN ('waiting', 'accepted', 'proposed', 'active')
     AND (TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status) THEN
    IF public.is_blocked(auth.uid()) THEN
      RAISE EXCEPTION 'Your account is paused.';
    ELSIF public.is_blocked(a) OR public.is_blocked(b) THEN
      RAISE EXCEPTION 'This person isn''t on Courtingly right now.';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER guard_standing BEFORE INSERT OR UPDATE ON public.gestures
  FOR EACH ROW EXECUTE FUNCTION public.guard_standing();
CREATE OR REPLACE TRIGGER guard_standing BEFORE INSERT OR UPDATE ON public.courtships
  FOR EACH ROW EXECUTE FUNCTION public.guard_standing();

-- Asks the email function to run now, instead of at its next five minutes.
-- The key is the public one already in every page of the site.
CREATE OR REPLACE FUNCTION public.send_notices_now() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://ihvzkailghbpqlwmwsve.supabase.co/functions/v1/send-member-emails',
    body := '{}'::jsonb,
    headers := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlodnprYWlsZ2hicHFsd213c3ZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzMxNzIwNzgsImV4cCI6MjA0ODc0ODA3OH0.dEYUNr-lB4mhHhmQUOvYF0WTqT0yL1vRp9A131drMas"}'::jsonb,
    timeout_milliseconds := 20000
  );
EXCEPTION WHEN OTHERS THEN
  NULL; -- it goes out within five minutes anyway
END $$;

CREATE OR REPLACE FUNCTION public.report_member(who uuid, why text, note text, about_message uuid, with_messages boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_variable
DECLARE
  me uuid := auth.uid();
  words text := btrim(coalesce(report_member.note, ''));
  picked timestamptz;
  talk jsonb := '[]';
  report uuid;
BEGIN
  IF me IS NULL OR who IS NULL OR who = me THEN
    RAISE EXCEPTION 'You can''t report this person.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = who) THEN
    RAISE EXCEPTION 'This person is no longer on Courtingly.';
  END IF;
  IF char_length(words) > 1000 THEN
    RAISE EXCEPTION 'Please keep it under 1,000 characters.';
  END IF;
  IF why = 'other' AND words = '' THEN
    RAISE EXCEPTION 'Please say what happened.';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('report ' || me::text, 0));
  IF (SELECT count(*) FROM public.reports r WHERE r.reporter_id = me AND r.reported_id = who AND r.status = 'open') >= 3 THEN
    RAISE EXCEPTION 'You have already reported this person. We are looking into it.';
  END IF;
  IF (SELECT count(*) FROM public.reports r WHERE r.reporter_id = me AND r.created_at > now() - interval '1 day') >= 10 THEN
    RAISE EXCEPTION 'You have sent a lot of reports today. Please write to josh@joshwbennett.com instead.';
  END IF;
  IF about_message IS NOT NULL THEN
    SELECT m.created_at INTO picked FROM public.messages m WHERE m.id = about_message AND m.sender_id = who AND m.recipient_id = me;
    IF picked IS NULL THEN
      RAISE EXCEPTION 'That message can''t be found.';
    END IF;
  END IF;

  -- Only this conversation, and only what surrounds the report.
  IF with_messages OR picked IS NOT NULL THEN
    WITH both_ways AS (
      SELECT m.* FROM public.messages m WHERE (m.sender_id, m.recipient_id) IN ((me, who), (who, me))
    ), near AS (
      (SELECT * FROM both_ways b WHERE b.created_at <= coalesce(picked, 'infinity') ORDER BY b.created_at DESC LIMIT 15)
      UNION
      (SELECT * FROM both_ways b WHERE b.created_at > picked ORDER BY b.created_at LIMIT 5)
    )
    SELECT coalesce(jsonb_agg(jsonb_build_object('theirs', n.sender_id = who, 'text', n.content, 'at', n.created_at, 'picked', n.id = about_message) ORDER BY n.created_at), '[]')
    INTO talk FROM near n;
  END IF;

  INSERT INTO public.reports (reporter_id, reported_id, reason, note, evidence)
  SELECT me, who, why, words, jsonb_build_object(
    'messages', talk,
    'reported', (SELECT jsonb_build_object('type', p.type, 'first_name', p.first_name, 'last_name', p.last_name, 'age', p.age, 'location', p.location, 'bio', p.bio, 'profile_image', p.profile_image) FROM public.profiles p WHERE p.id = who),
    'reporter', (SELECT jsonb_build_object('type', p.type, 'first_name', p.first_name, 'last_name', p.last_name, 'age', p.age, 'location', p.location, 'profile_image', p.profile_image) FROM public.profiles p WHERE p.id = me)
  )
  RETURNING id INTO report;

  INSERT INTO public.notices (email, kind, details)
  SELECT u.email, 'report', jsonb_build_object('id', report, 'reason', why, 'note', words, 'reported', r.evidence->'reported', 'reporter', r.evidence->'reporter')
  FROM public.admins a JOIN auth.users u ON u.id = a.user_id, public.reports r WHERE r.id = report;
  PERFORM public.send_notices_now();
END $$;

-- What the signed-in member needs to be told about their own account.
CREATE OR REPLACE FUNCTION public.my_standing() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object('state', s.state, 'warning', s.warning) FROM public.standing s WHERE s.user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.acknowledge_warning() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.standing SET warning = NULL WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.admin_reports() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  RETURN (
    SELECT coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object(
      'state', coalesce((SELECT s.state FROM public.standing s WHERE s.user_id = r.reported_id), 'good'),
      'earlier', (SELECT count(*) FROM public.reports o WHERE o.reported_id = r.reported_id AND o.created_at < r.created_at),
      'by_reporter', (SELECT count(*) FROM public.reports o WHERE o.reporter_id = r.reporter_id),
      'joined', (SELECT u.created_at FROM auth.users u WHERE u.id = r.reported_id)
    ) ORDER BY (r.status = 'open') DESC, r.created_at DESC), '[]')
    FROM (SELECT * FROM public.reports ORDER BY (status = 'open') DESC, created_at DESC LIMIT 200) r
  );
END $$;

CREATE OR REPLACE FUNCTION public.admin_open_reports() RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE WHEN public.is_admin() THEN (SELECT count(*)::integer FROM public.reports WHERE status = 'open') END;
$$;

CREATE OR REPLACE FUNCTION public.decide_report(report uuid, decision text, words text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_variable
DECLARE
  who uuid;
  said text := btrim(coalesce(words, ''));
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  IF decision NOT IN ('dismissed', 'warned', 'paused', 'banned') THEN
    RAISE EXCEPTION 'Choose what to do.';
  END IF;
  IF char_length(said) > 1000 THEN
    RAISE EXCEPTION 'Please keep it under 1,000 characters.';
  END IF;
  SELECT r.reported_id INTO who FROM public.reports r WHERE r.id = report FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'That report can''t be found.';
  END IF;

  IF decision = 'dismissed' THEN
    UPDATE public.reports r SET status = decision, decided_at = now(), decided_by = auth.uid() WHERE r.id = report;
    RETURN;
  END IF;
  IF who IS NULL THEN
    RAISE EXCEPTION 'This person has deleted their account.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = who) THEN
    RAISE EXCEPTION 'You can''t do this to an owner''s account.';
  END IF;

  -- One decision answers every open report about the same person.
  UPDATE public.reports r SET status = decision, decided_at = now(), decided_by = auth.uid()
  WHERE r.id = report OR (r.reported_id = who AND r.status = 'open');

  INSERT INTO public.standing AS s (user_id, state, warning)
  VALUES (who, CASE WHEN decision = 'warned' THEN 'good' ELSE decision END, CASE WHEN decision = 'warned' THEN said END)
  ON CONFLICT (user_id) DO UPDATE SET
    state = CASE WHEN decision = 'warned' THEN s.state ELSE decision END,
    warning = CASE WHEN decision = 'warned' THEN said ELSE s.warning END,
    updated_at = now();

  IF decision <> 'warned' THEN
    -- Nothing from them stays waiting or unread for other people.
    UPDATE public.gestures g SET status = 'closed', unseen_by = NULL WHERE who IN (g.sender_id, g.recipient_id) AND g.status = 'waiting';
    UPDATE public.gestures g SET unseen_by = NULL WHERE who IN (g.sender_id, g.recipient_id) AND g.unseen_by IS NOT NULL;
    UPDATE public.courtships c SET status = 'closed', unseen_by = NULL WHERE who IN (c.proposer_id, c.partner_id) AND c.status = 'proposed';
    UPDATE public.messages m SET read_at = now() WHERE m.sender_id = who AND m.read_at IS NULL;
  END IF;
  IF decision = 'banned' THEN
    UPDATE public.courtships c SET status = 'ended', ended_at = now(), ended_by = who, unseen_by = NULL
    WHERE who IN (c.proposer_id, c.partner_id) AND c.status = 'active';
    UPDATE auth.users u SET banned_until = now() + interval '100 years' WHERE u.id = who;
    DELETE FROM auth.sessions x WHERE x.user_id = who;
  END IF;

  INSERT INTO public.notices (email, kind, details)
  SELECT u.email, decision, jsonb_build_object('words', said) FROM auth.users u WHERE u.id = who;
  PERFORM public.send_notices_now();
END $$;

CREATE OR REPLACE FUNCTION public.lift_block(who uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  UPDATE public.standing s SET state = 'good', updated_at = now() WHERE s.user_id = who AND s.state <> 'good';
  IF NOT FOUND THEN
    RETURN;
  END IF;
  UPDATE auth.users u SET banned_until = NULL WHERE u.id = who;
  INSERT INTO public.notices (email, kind) SELECT u.email, 'lifted' FROM auth.users u WHERE u.id = who;
  PERFORM public.send_notices_now();
END $$;

-- For the email function.
CREATE OR REPLACE FUNCTION public.claim_notices() RETURNS SETOF public.notices
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.notices SET sent_at = now()
  WHERE id IN (
    SELECT id FROM public.notices WHERE sent_at IS NULL AND created_at > now() - interval '3 days'
    ORDER BY created_at LIMIT 50 FOR UPDATE SKIP LOCKED
  )
  RETURNING *;
$$;

CREATE OR REPLACE FUNCTION public.release_notices(ids uuid[]) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.notices SET sent_at = NULL WHERE id = ANY (ids);
$$;

-- As before, but never to or about someone paused or banned.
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
      AND NOT public.is_blocked(w.user_id) AND NOT public.is_blocked(w.other_id)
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

REVOKE ALL ON FUNCTION public.is_admin(), public.is_blocked(uuid), public.blocked_ids(), public.guard_standing(), public.send_notices_now(),
  public.report_member(uuid, text, text, uuid, boolean), public.my_standing(), public.acknowledge_warning(), public.admin_reports(),
  public.admin_open_reports(), public.decide_report(uuid, text, text), public.lift_block(uuid), public.claim_notices(), public.release_notices(uuid[])
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.blocked_ids(), public.report_member(uuid, text, text, uuid, boolean), public.my_standing(), public.acknowledge_warning(),
  public.admin_reports(), public.admin_open_reports(), public.decide_report(uuid, text, text), public.lift_block(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_notices(), public.release_notices(uuid[]) TO service_role;

NOTIFY pgrst, 'reload schema';
