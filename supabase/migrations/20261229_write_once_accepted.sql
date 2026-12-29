-- Messages open once a pledge, favor, blessing or invitation is accepted, and
-- either person can close a conversation for good. Safe to run more than once.

BEGIN;

-- A father can now go first, by inviting a knight to call.
ALTER TABLE public.gestures DROP CONSTRAINT IF EXISTS gestures_kind_check;
ALTER TABLE public.gestures ADD CONSTRAINT gestures_kind_check
  CHECK (kind IN ('pledge', 'favor', 'blessing', 'invitation'));

-- Who closed which conversation. Nobody reads this directly: people are only
-- told that a conversation is closed, not by whom.
CREATE TABLE IF NOT EXISTS public.closed_conversations (
  closer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  other_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (closer_id, other_id)
);
CREATE INDEX IF NOT EXISTS closed_conversations_other_idx ON public.closed_conversations (other_id);
ALTER TABLE public.closed_conversations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.closed_conversations FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_closed(a uuid, b uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.closed_conversations WHERE (closer_id, other_id) IN ((a, b), (b, a)));
$$;

-- Everyone the signed-in person has a closed conversation with.
CREATE OR REPLACE FUNCTION public.closed_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT other_id FROM public.closed_conversations WHERE closer_id = auth.uid()
  UNION SELECT closer_id FROM public.closed_conversations WHERE other_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.may_write(other_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT NOT public.is_closed(auth.uid(), other_id) AND EXISTS (
    SELECT 1 FROM public.gestures
    WHERE status = 'accepted'
      AND (sender_id, recipient_id) IN ((auth.uid(), other_id), (other_id, auth.uid()))
  );
$$;

CREATE OR REPLACE FUNCTION public.may_court(other_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.may_write(other_id) AND EXISTS (
    SELECT 1 FROM public.profiles a, public.profiles b
    WHERE a.id = auth.uid() AND b.id = other_id AND (a.type = 'knight') <> (b.type = 'knight')
  );
$$;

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
    WHEN my_type = 'patriarch' AND their_type = 'knight' THEN 'invitation'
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
  IF public.is_closed(me, to_id) THEN
    RAISE EXCEPTION 'This conversation is closed.';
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

-- Closes a conversation for both people, for good. Ends their courtship too, so
-- that nobody has to take two steps to get away from someone.
CREATE OR REPLACE FUNCTION public.close_conversation(with_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid();
BEGIN
  PERFORM public.courtship_lock(me, with_id);
  IF public.is_closed(me, with_id) THEN
    RETURN;
  END IF;
  IF NOT public.may_write(with_id) THEN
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

-- The rule itself: you can only write to someone once one of you has accepted.
DROP POLICY IF EXISTS "Users can insert their own messages" ON public.messages;
DROP POLICY IF EXISTS "Write once accepted" ON public.messages;
CREATE POLICY "Write once accepted" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = sender_id AND public.may_write(recipient_id));

-- Sent messages could be edited, even readdressed to someone else, which would
-- get around the rule. The site never edits messages. Marking them read goes
-- through mark_conversation_read().
DROP POLICY IF EXISTS "Users can update their own messages" ON public.messages;
REVOKE ALL ON public.messages FROM anon;
REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.messages FROM authenticated;

REVOKE ALL ON FUNCTION public.is_closed(uuid, uuid), public.closed_ids(), public.may_write(uuid), public.close_conversation(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.closed_ids(), public.may_write(uuid), public.close_conversation(uuid) TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
