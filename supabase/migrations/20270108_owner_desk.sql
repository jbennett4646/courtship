-- The owner's desk: what needs him, the words on each page, members, and switches.

-- Words -------------------------------------------------------------------
-- Pages keep their original words in the code. A row here replaces them.
CREATE TABLE IF NOT EXISTS public.site_words (
  page text PRIMARY KEY CHECK (page IN ('home', 'faq', 'ledger', 'privacy')),
  words jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS public.words_log ( -- earlier versions, so old words can come back
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  page text NOT NULL,
  words jsonb NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.site_words ENABLE ROW LEVEL SECURITY; -- no policies on any of these: only the functions below
ALTER TABLE public.words_log ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.site_words(page text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT w.words FROM public.site_words w WHERE w.page = site_words.page;
$$;

CREATE OR REPLACE FUNCTION public.save_words(page text, words jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_variable
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  ELSIF jsonb_typeof(words) IS DISTINCT FROM 'object' OR char_length(words::text) > 200000 THEN
    RAISE EXCEPTION 'Those words are too long to save.';
  END IF;
  IF page IN ('founder', 'family-gift') THEN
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

CREATE OR REPLACE FUNCTION public.words_history(page text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_variable
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'words', l.words, 'saved_at', l.saved_at) ORDER BY l.id DESC), '[]')
    FROM public.words_log l WHERE l.page = page);
END $$;

-- Switches ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  only_row boolean PRIMARY KEY DEFAULT true CHECK (only_row),
  joins_open boolean NOT NULL DEFAULT true,
  announcement text NOT NULL DEFAULT '',
  announcement_on boolean NOT NULL DEFAULT false
);
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.site_settings DEFAULT VALUES ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.site_settings() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object('joins_open', s.joins_open, 'announcement', CASE WHEN s.announcement_on THEN s.announcement ELSE '' END) FROM public.site_settings s;
$$;

CREATE OR REPLACE FUNCTION public.save_settings(joins_open boolean, announcement text, announcement_on boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_variable
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  ELSIF char_length(announcement) > 200 THEN
    RAISE EXCEPTION 'Please keep the announcement under 200 characters.';
  ELSIF announcement_on AND btrim(coalesce(announcement, '')) = '' THEN
    RAISE EXCEPTION 'Write the announcement first.';
  END IF;
  UPDATE public.site_settings s SET joins_open = joins_open, announcement = btrim(coalesce(announcement, '')), announcement_on = coalesce(announcement_on, false)
  WHERE s.only_row;
END $$;

-- The same, with the words of an announcement that is off.
CREATE OR REPLACE FUNCTION public.admin_settings() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT to_jsonb(s) FROM public.site_settings s WHERE public.is_admin();
$$;

-- The sign-up page says so first. This stops anyone going around it.
CREATE OR REPLACE FUNCTION public.guard_joins() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.site_settings s WHERE NOT s.joins_open) THEN
    RAISE EXCEPTION 'Courtingly isn''t taking new members right now.';
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER guard_joins BEFORE INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.guard_joins();

CREATE OR REPLACE FUNCTION public.show_page(page text, show boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  UPDATE public.owner_pages SET shown = coalesce(show, false) WHERE name = page;
END $$;

-- Today ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.kept_signups (user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE);
ALTER TABLE public.kept_signups ENABLE ROW LEVEL SECURITY;

-- Never confirmed, never signed in, and either days old or one of those
-- Gmail addresses with dots scattered through it that bots use.
CREATE OR REPLACE FUNCTION public.odd_signups() RETURNS SETOF auth.users
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT u.* FROM auth.users u
  WHERE u.email_confirmed_at IS NULL AND u.last_sign_in_at IS NULL
    AND (u.created_at < now() - interval '3 days' OR u.email ~* '^([^.@]*\.){3,}[^@]*@(gmail|googlemail)\.com$')
    AND NOT EXISTS (SELECT 1 FROM public.kept_signups k WHERE k.user_id = u.id)
    AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
    AND NOT EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = u.id);
$$;
REVOKE ALL ON FUNCTION public.odd_signups() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_desk() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'ledger', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'husband', e.husband, 'wife', e.wife) ORDER BY e.created_at), '[]') FROM public.ledger_entries e WHERE e.status = 'waiting'),
    'reports', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'reason', r.reason, 'reported', r.evidence->'reported') ORDER BY r.created_at), '[]') FROM public.reports r WHERE r.status = 'open'),
    'signups', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'created_at', u.created_at) ORDER BY u.created_at DESC), '[]') FROM public.odd_signups() u),
    'joined', (SELECT count(*) FROM auth.users u WHERE u.email_confirmed_at > now() - interval '7 days' AND NOT EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = u.id)),
    'interest', (SELECT count(*) FROM public.gestures g WHERE g.created_at > now() - interval '7 days'),
    'accepted', (SELECT count(*) FROM public.gestures g WHERE g.status = 'accepted' AND g.answered_at > now() - interval '7 days'),
    'visible', (SELECT count(*) FROM public.profiles p WHERE p.complete AND NOT p.founder AND NOT public.is_blocked(p.id))
  );
END $$;

-- For the button on Settings. Nothing at all for anyone but the owner.
CREATE OR REPLACE FUNCTION public.desk_count() RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE WHEN public.is_admin() THEN ((SELECT count(*) FROM public.ledger_entries WHERE status = 'waiting')
    + (SELECT count(*) FROM public.reports WHERE status = 'open') + (SELECT count(*) FROM public.odd_signups()))::integer END;
$$;

CREATE OR REPLACE FUNCTION public.keep_signup(who uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.kept_signups (user_id) SELECT u.id FROM auth.users u WHERE u.id = who ON CONFLICT DO NOTHING;
END $$;

-- People --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_people() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  RETURN (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', u.id, 'email', u.email, 'created_at', u.created_at, 'confirmed', u.email_confirmed_at IS NOT NULL,
      'type', p.type, 'first_name', p.first_name, 'last_name', p.last_name, 'profile_image', p.profile_image, 'complete', coalesce(p.complete, false),
      'percent', CASE WHEN p.id IS NULL THEN 0 ELSE floor(100 - 100.0 * cardinality(public.unanswered(to_jsonb(p))) / cardinality(public.unanswered(jsonb_build_object('type', p.type)))) END,
      'state', coalesce(s.state, 'good'), 'owner', a.user_id IS NOT NULL
    ) ORDER BY u.created_at DESC), '[]')
    FROM auth.users u
    LEFT JOIN public.profiles p ON p.id = u.id
    LEFT JOIN public.standing s ON s.user_id = u.id
    LEFT JOIN public.admins a ON a.user_id = u.id
  );
END $$;

-- Hides someone until the owner opens their account again (lift_block).
CREATE OR REPLACE FUNCTION public.pause_member(who uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  ELSIF EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = who) THEN
    RAISE EXCEPTION 'You can''t do this to an owner''s account.';
  END IF;
  INSERT INTO public.standing AS s (user_id, state) SELECT u.id, 'paused' FROM auth.users u WHERE u.id = who
  ON CONFLICT (user_id) DO UPDATE SET state = 'paused', updated_at = now() WHERE s.state = 'good';
END $$;

NOTIFY pgrst, 'reload schema';
