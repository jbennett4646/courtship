-- A page where people can give to help new families. Hidden until the owner
-- shows it. The payment happens on Stripe's pages, whose addresses are kept
-- under "links" in the page's content, by amount.
INSERT INTO public.owner_pages (name, shown, content) VALUES ('give', false, $json${"title": "Light a new home", "lead": "Every gift helps a couple who met on Courtingly start their family.", "sections": [{"heading": "Where your gift goes", "paragraphs": ["Every gift goes to couples in the Marriage Ledger who are starting a family. None of it pays for running Courtingly, and the owner keeps none of it.", "The only thing taken out is Stripe's card fee, about a dollar on a gift of $25."]}, {"heading": "How couples are chosen", "paragraphs": ["Once a year, we read what each couple wrote for the Ledger and choose where the money would help most. Giving doesn't help anyone's chances.", "Each year we'll say how much was given and where it went."]}, {"heading": "Good to know", "paragraphs": ["Courtingly isn't a registered charity, so your gift isn't tax-deductible.", "Stripe handles the payment and emails your receipt. We can see your name, your email and what you gave, but never your card number. Other members can't see who gave.", "Questions? Write to josh@joshwbennett.com."]}]}$json$) ON CONFLICT (name) DO NOTHING;

-- What Stripe says was given (see functions/stripe-gifts). No names or emails.
CREATE TABLE IF NOT EXISTS public.gifts (
  payment text PRIMARY KEY, -- Stripe's id, so the same gift is never counted twice
  cents integer NOT NULL CHECK (cents > 0),
  refunded integer NOT NULL DEFAULT 0 CHECK (refunded BETWEEN 0 AND cents),
  given_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY; -- no policies: only the numbers below

CREATE OR REPLACE FUNCTION public.show_page(page text, show boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  ELSIF show AND page = 'give' AND NOT EXISTS (SELECT 1 FROM public.owner_pages o WHERE o.name = 'give' AND o.content->'links' ?& ARRAY['10', '25', '50', '100', 'other']) THEN
    RAISE EXCEPTION 'Stripe needs to be connected first.';
  END IF;
  UPDATE public.owner_pages SET shown = coalesce(show, false) WHERE name = page;
END $$;

-- The same as before, for any of the owner's pages.
CREATE OR REPLACE FUNCTION public.save_words(page text, words jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_variable
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  ELSIF jsonb_typeof(words) IS DISTINCT FROM 'object' OR char_length(words::text) > 200000 THEN
    RAISE EXCEPTION 'Those words are too long to save.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.owner_pages o WHERE o.name = page) THEN
    -- Keep what was there before the first change too.
    INSERT INTO public.words_log (page, words, saved_at)
    SELECT o.name, o.content, now() - interval '1 second' FROM public.owner_pages o
    WHERE o.name = page AND NOT EXISTS (SELECT 1 FROM public.words_log l WHERE l.page = o.name);
    UPDATE public.owner_pages o SET content = o.content || words WHERE o.name = page;
  ELSIF page IN ('home', 'faq', 'ledger', 'privacy') THEN
    INSERT INTO public.site_words AS w (page, words) VALUES (page, words) ON CONFLICT ON CONSTRAINT site_words_pkey DO UPDATE SET words = excluded.words;
  ELSE
    RAISE EXCEPTION 'That page can''t be changed here.';
  END IF;
  INSERT INTO public.words_log (page, words) VALUES (page, words);
  DELETE FROM public.words_log l WHERE l.page = page
    AND l.id NOT IN (SELECT k.id FROM public.words_log k WHERE k.page = page ORDER BY k.id DESC LIMIT 20);
END $$;

-- With the gifts, too.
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
      UNION ALL SELECT 'gifts', f.given_at AT TIME ZONE 'America/New_York', 1 FROM public.gifts f WHERE f.refunded < f.cents
      UNION ALL SELECT 'given', f.given_at AT TIME ZONE 'America/New_York', f.cents - f.refunded FROM public.gifts f -- in cents
    ), counts AS (
      SELECT k.kind, jsonb_build_array(
        coalesce(sum(t.n) FILTER (WHERE t.at >= today - interval '6 days'), 0),
        coalesce(sum(t.n) FILTER (WHERE t.at >= month), 0),
        coalesce(sum(t.n) FILTER (WHERE t.at >= month - interval '1 month' AND t.at < month), 0),
        coalesce(sum(t.n), 0)) AS n
      FROM unnest(ARRAY['visits', 'joined', 'left', 'interest', 'accepted', 'messages', 'courtships', 'marriages', 'ledger', 'gifts', 'given']) AS k(kind)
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
