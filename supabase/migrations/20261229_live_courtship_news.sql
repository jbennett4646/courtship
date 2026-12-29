-- Lets the site hear about pledges, favors, blessings and courtships as they
-- happen, as it already does for messages. The existing access rules still
-- apply: people are only told about their own. Safe to run more than once.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['gestures', 'courtships'] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;
