-- Pledges, favors and blessings; keepsakes; and declared courtships.
-- Only adds new tables and functions: profiles and messages are untouched.
-- Safe to run more than once.
--
-- People can read their own rows, and nothing else. Every change goes through
-- the functions below, so the rules can't be skipped by calling the API directly.

BEGIN;

-- kind: what the sender gave. A knight pledges to a lady, a lady sends a knight
-- her favor, and a knight asks a patriarch for his blessing.
CREATE TABLE IF NOT EXISTS public.gestures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('pledge', 'favor', 'blessing')),
  reasons text[] NOT NULL DEFAULT '{}',
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  -- closed: taken back, or set aside because one of them began a courtship
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'accepted', 'declined', 'closed')),
  unseen_by uuid, -- who hasn't seen the latest news yet
  created_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  UNIQUE (sender_id, recipient_id),
  CHECK (sender_id <> recipient_id)
);
CREATE INDEX IF NOT EXISTS gestures_recipient_idx ON public.gestures (recipient_id, status);

CREATE TABLE IF NOT EXISTS public.keepsakes (
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, profile_id)
);
CREATE INDEX IF NOT EXISTS keepsakes_profile_idx ON public.keepsakes (profile_id);

CREATE TABLE IF NOT EXISTS public.courtships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  partner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'active', 'declined', 'ended', 'closed')),
  unseen_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  began_at timestamptz,
  ended_at timestamptz,
  ended_by uuid,
  CHECK (proposer_id <> partner_id)
);
CREATE INDEX IF NOT EXISTS courtships_proposer_idx ON public.courtships (proposer_id, status);
CREATE INDEX IF NOT EXISTS courtships_partner_idx ON public.courtships (partner_id, status);

ALTER TABLE public.gestures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.keepsakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courtships ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.gestures, public.keepsakes, public.courtships FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.gestures, public.keepsakes, public.courtships TO authenticated;
GRANT INSERT, DELETE ON public.keepsakes TO authenticated;

DROP POLICY IF EXISTS "See your own gestures" ON public.gestures;
CREATE POLICY "See your own gestures" ON public.gestures
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IN (sender_id, recipient_id));

DROP POLICY IF EXISTS "See your own courtships" ON public.courtships;
CREATE POLICY "See your own courtships" ON public.courtships
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IN (proposer_id, partner_id));

-- Keepsakes are private: the person kept is never told and can't find out.
DROP POLICY IF EXISTS "See your own keepsakes" ON public.keepsakes;
CREATE POLICY "See your own keepsakes" ON public.keepsakes
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = owner_id);
DROP POLICY IF EXISTS "Add your own keepsakes" ON public.keepsakes;
CREATE POLICY "Add your own keepsakes" ON public.keepsakes
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = owner_id);
DROP POLICY IF EXISTS "Remove your own keepsakes" ON public.keepsakes;
CREATE POLICY "Remove your own keepsakes" ON public.keepsakes
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = owner_id);

-- Helpers. Nobody can call these two directly.

-- Makes two people's changes happen one at a time, so double taps and both
-- people acting at once can't break the rules.
CREATE OR REPLACE FUNCTION public.courtship_lock(a uuid, b uuid) RETURNS void
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF a IS NULL THEN
    RAISE EXCEPTION 'Please sign in first.';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(least(a, b)::text, 0));
  PERFORM pg_advisory_xact_lock(hashtextextended(greatest(a, b)::text, 0));
END $$;

CREATE OR REPLACE FUNCTION public.is_courting(who uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.courtships WHERE status = 'active' AND who IN (proposer_id, partner_id));
$$;

-- Who is in a courtship. Says only that they are, never with whom.
CREATE OR REPLACE FUNCTION public.courting_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT proposer_id FROM public.courtships WHERE status = 'active'
  UNION SELECT partner_id FROM public.courtships WHERE status = 'active';
$$;

-- How many things are waiting for the signed-in person to see or answer.
CREATE OR REPLACE FUNCTION public.courtship_news() RETURNS bigint
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT (SELECT count(*) FROM public.gestures
          WHERE (recipient_id = auth.uid() AND status = 'waiting') OR unseen_by = auth.uid())
       + (SELECT count(*) FROM public.courtships
          WHERE (partner_id = auth.uid() AND status = 'proposed') OR unseen_by = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.mark_courtship_news_seen() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.gestures SET unseen_by = NULL WHERE unseen_by = auth.uid();
  UPDATE public.courtships SET unseen_by = NULL WHERE unseen_by = auth.uid();
END $$;

-- Pledge, favor or blessing: which one follows from who the two people are.
CREATE OR REPLACE FUNCTION public.send_gesture(to_id uuid, reasons text[], note text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := auth.uid();
  my_type text;
  their_type text;
  what text;
  mine text;
  words text := btrim(coalesce(send_gesture.note, ''));
  picks text[] := coalesce(send_gesture.reasons, '{}');
BEGIN
  PERFORM public.courtship_lock(me, to_id);
  SELECT type INTO my_type FROM public.profiles WHERE id = me;
  SELECT type INTO their_type FROM public.profiles WHERE id = to_id;
  what := CASE
    WHEN my_type = 'knight' AND their_type = 'lady' THEN 'pledge'
    WHEN my_type = 'knight' AND their_type = 'patriarch' THEN 'blessing'
    WHEN my_type = 'lady' AND their_type = 'knight' THEN 'favor'
  END;
  IF what IS NULL THEN
    RAISE EXCEPTION 'You can''t send this to this person.';
  END IF;
  IF cardinality(picks) > 6 OR EXISTS (SELECT 1 FROM unnest(picks) r WHERE r IS NULL OR char_length(r) > 40) THEN
    RAISE EXCEPTION 'Those reasons can''t be used.';
  END IF;
  IF char_length(words) > 500 THEN
    RAISE EXCEPTION 'Please keep it under 500 characters.';
  END IF;
  IF words = '' AND (cardinality(picks) = 0 OR what = 'blessing') THEN
    RAISE EXCEPTION 'Please say a little about why.';
  END IF;
  IF public.is_courting(me) THEN
    RAISE EXCEPTION 'You are already in a courtship.';
  END IF;
  IF public.is_courting(to_id) THEN
    RAISE EXCEPTION 'They are in a courtship now.';
  END IF;

  -- Theirs was already waiting: a pledge has met a favor.
  UPDATE public.gestures g SET status = 'accepted', answered_at = now(), unseen_by = to_id
  WHERE g.sender_id = to_id AND g.recipient_id = me AND g.status = 'waiting';
  IF FOUND THEN
    RETURN 'accepted';
  END IF;

  IF EXISTS (SELECT 1 FROM public.gestures g WHERE g.sender_id = to_id AND g.recipient_id = me AND g.status = 'accepted') THEN
    RETURN 'accepted';
  END IF;
  SELECT g.status INTO mine FROM public.gestures g WHERE g.sender_id = me AND g.recipient_id = to_id;
  IF mine IN ('waiting', 'accepted') THEN
    RETURN mine;
  ELSIF mine = 'declined' THEN
    RAISE EXCEPTION 'They have kindly declined.';
  END IF;
  IF (SELECT count(*) FROM public.gestures g WHERE g.sender_id = me AND g.status = 'waiting') >= 3 THEN
    RAISE EXCEPTION 'You have three waiting for an answer. Take one back to send another.';
  END IF;

  INSERT INTO public.gestures AS g (sender_id, recipient_id, kind, reasons, note)
  VALUES (me, to_id, what, picks, words)
  ON CONFLICT (sender_id, recipient_id) DO UPDATE
    SET kind = excluded.kind, reasons = excluded.reasons, note = excluded.note,
        status = 'waiting', unseen_by = NULL, answered_at = NULL, created_at = now();
  RETURN 'waiting';
END $$;

CREATE OR REPLACE FUNCTION public.answer_gesture(from_id uuid, accept boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid();
BEGIN
  PERFORM public.courtship_lock(me, from_id);
  UPDATE public.gestures g
  SET status = CASE WHEN accept THEN 'accepted' ELSE 'declined' END,
      answered_at = now(),
      -- A decline waits quietly in their list rather than alerting them.
      unseen_by = CASE WHEN accept THEN from_id END
  WHERE g.sender_id = from_id AND g.recipient_id = me AND g.status = 'waiting';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This is no longer waiting for an answer.';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.withdraw_gesture(to_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid();
BEGIN
  PERFORM public.courtship_lock(me, to_id);
  UPDATE public.gestures g SET status = 'closed'
  WHERE g.sender_id = me AND g.recipient_id = to_id AND g.status = 'waiting';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'They have already answered.';
  END IF;
END $$;

-- Two people may court once they've accepted each other, or have both written.
CREATE OR REPLACE FUNCTION public.may_court(other_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles a, public.profiles b
    WHERE a.id = auth.uid() AND b.id = other_id AND (a.type = 'knight') <> (b.type = 'knight')
  ) AND (
    EXISTS (
      SELECT 1 FROM public.gestures
      WHERE status = 'accepted'
        AND (sender_id, recipient_id) IN ((auth.uid(), other_id), (other_id, auth.uid()))
    ) OR (
      EXISTS (SELECT 1 FROM public.messages WHERE sender_id = auth.uid() AND recipient_id = other_id)
      AND EXISTS (SELECT 1 FROM public.messages WHERE sender_id = other_id AND recipient_id = auth.uid())
    )
  );
$$;

-- Starts a courtship. Both people's other pledges, favors and requests close.
CREATE OR REPLACE FUNCTION public.begin_courtship(courtship_id uuid) RETURNS void
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE c public.courtships;
BEGIN
  UPDATE public.courtships SET status = 'active', began_at = now(), unseen_by = proposer_id
  WHERE id = courtship_id RETURNING * INTO c;
  UPDATE public.courtships SET status = 'closed', unseen_by = NULL
  WHERE status = 'proposed'
    AND (proposer_id IN (c.proposer_id, c.partner_id) OR partner_id IN (c.proposer_id, c.partner_id));
  UPDATE public.gestures
  SET status = CASE WHEN sender_id IN (c.proposer_id, c.partner_id) AND recipient_id IN (c.proposer_id, c.partner_id)
                    THEN 'accepted' ELSE 'closed' END,
      answered_at = now()
  WHERE status = 'waiting'
    AND (sender_id IN (c.proposer_id, c.partner_id) OR recipient_id IN (c.proposer_id, c.partner_id));
END $$;

CREATE OR REPLACE FUNCTION public.declare_courtship(other_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := auth.uid();
  theirs uuid;
BEGIN
  PERFORM public.courtship_lock(me, other_id);
  IF NOT public.may_court(other_id) THEN
    RAISE EXCEPTION 'Get to know each other first: you both need to have written, or accepted each other''s interest.';
  END IF;
  IF public.is_courting(me) THEN
    RAISE EXCEPTION 'You are already in a courtship.';
  END IF;
  IF public.is_courting(other_id) THEN
    RAISE EXCEPTION 'They are in a courtship now.';
  END IF;
  SELECT id INTO theirs FROM public.courtships
  WHERE proposer_id = other_id AND partner_id = me AND status = 'proposed';
  IF theirs IS NOT NULL THEN
    PERFORM public.begin_courtship(theirs);
    RETURN 'active';
  END IF;
  IF EXISTS (SELECT 1 FROM public.courtships WHERE proposer_id = me AND status = 'proposed') THEN
    RAISE EXCEPTION 'You have already asked someone. Take that back to ask someone else.';
  END IF;
  INSERT INTO public.courtships (proposer_id, partner_id) VALUES (me, other_id);
  RETURN 'proposed';
END $$;

CREATE OR REPLACE FUNCTION public.answer_courtship(from_id uuid, accept boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := auth.uid();
  asked uuid;
BEGIN
  PERFORM public.courtship_lock(me, from_id);
  SELECT id INTO asked FROM public.courtships
  WHERE proposer_id = from_id AND partner_id = me AND status = 'proposed';
  IF asked IS NULL THEN
    RAISE EXCEPTION 'This is no longer waiting for an answer.';
  END IF;
  IF accept THEN
    IF public.is_courting(me) OR public.is_courting(from_id) THEN
      RAISE EXCEPTION 'One of you is already in a courtship.';
    END IF;
    PERFORM public.begin_courtship(asked);
  ELSE
    UPDATE public.courtships SET status = 'declined', ended_at = now() WHERE id = asked;
  END IF;
END $$;

-- Takes back a proposal, or ends a courtship. Either person can end one.
CREATE OR REPLACE FUNCTION public.end_courtship(other_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid();
BEGIN
  PERFORM public.courtship_lock(me, other_id);
  UPDATE public.courtships
  SET status = 'ended', ended_at = now(), ended_by = me, unseen_by = other_id
  WHERE status = 'active' AND (proposer_id, partner_id) IN ((me, other_id), (other_id, me));
  IF FOUND THEN
    RETURN;
  END IF;
  UPDATE public.courtships SET status = 'closed'
  WHERE status = 'proposed' AND proposer_id = me AND partner_id = other_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'There is no courtship to end.';
  END IF;
END $$;

REVOKE ALL ON FUNCTION
  public.courtship_lock(uuid, uuid), public.is_courting(uuid), public.begin_courtship(uuid),
  public.courting_ids(), public.courtship_news(), public.mark_courtship_news_seen(),
  public.send_gesture(uuid, text[], text), public.answer_gesture(uuid, boolean), public.withdraw_gesture(uuid),
  public.may_court(uuid), public.declare_courtship(uuid), public.answer_courtship(uuid, boolean), public.end_courtship(uuid)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION
  public.courting_ids(), public.courtship_news(), public.mark_courtship_news_seen(),
  public.send_gesture(uuid, text[], text), public.answer_gesture(uuid, boolean), public.withdraw_gesture(uuid),
  public.may_court(uuid), public.declare_courtship(uuid), public.answer_courtship(uuid, boolean), public.end_courtship(uuid)
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
