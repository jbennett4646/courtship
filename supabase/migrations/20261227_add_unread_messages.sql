-- Unread message tracking.
-- Safe to run more than once. Until it has been run, the site works as before
-- and simply shows no unread markers.

BEGIN;

-- The first time only: add read_at if needed, and treat every message sent
-- before today's launch as read so nobody opens the site to a wall of old
-- "unread" messages.
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS read_at timestamptz;

DO $$
BEGIN
  IF to_regprocedure('public.get_unread_counts()') IS NULL THEN
    UPDATE public.messages SET read_at = now() WHERE read_at IS NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS messages_unread_idx
  ON public.messages (recipient_id, sender_id)
  WHERE read_at IS NULL;

-- How many unread messages the signed-in person has from each sender.
-- Senders who deleted their profile are left out: their conversations no
-- longer appear in the inbox, so they could never be marked read.
CREATE OR REPLACE FUNCTION public.get_unread_counts()
RETURNS TABLE (sender_id text, unread bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT m.sender_id::text, count(*)
  FROM public.messages m
  WHERE m.recipient_id::text = auth.uid()::text
    AND m.read_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id::text = m.sender_id::text
    )
  GROUP BY m.sender_id;
$$;

-- Marks everything the signed-in person received from one sender as read.
-- This is a function, not an UPDATE policy, so that people can never edit the
-- text of messages they received.
CREATE OR REPLACE FUNCTION public.mark_conversation_read(other_user text)
RETURNS void
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.messages m
  SET read_at = now()
  WHERE m.recipient_id::text = auth.uid()::text
    AND m.sender_id::text = other_user
    AND m.read_at IS NULL;
$$;

REVOKE ALL ON FUNCTION public.get_unread_counts() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mark_conversation_read(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_unread_counts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_conversation_read(text) TO authenticated;

COMMIT;

-- Let the API see the new functions right away.
NOTIFY pgrst, 'reload schema';
