-- Founder: visible to everyone, but nobody can be matched with them.
-- Complete: a profile is hidden, and can't show interest in anyone, until every
-- question for its role is answered and it has a photo.
-- Both are worked out here on every save, so nobody can set them for themselves.

ALTER TYPE public.distinctive_features_enum ADD VALUE IF NOT EXISTS 'None in particular';

ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS founder boolean NOT NULL DEFAULT false;
UPDATE public.admins SET founder = true WHERE user_id = (SELECT id FROM auth.users WHERE email = 'jbennett4646@gmail.com');

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS founder boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS complete boolean NOT NULL DEFAULT false;

-- What each role answers. Keep in step with src/lib/settingsFields.ts.
CREATE OR REPLACE FUNCTION public.unanswered(p jsonb) RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT coalesce(array_agg(key), '{}')
  FROM unnest(
    ARRAY['profile_image', 'first_name', 'last_name', 'age', 'location', 'bio', 'church', 'denomination', 'race', 'hair_color', 'eye_color',
      'college_education', 'traditional_values', 'skills', 'interests']
    || CASE WHEN p->>'type' = 'patriarch' THEN
      ARRAY['desired_qualities', 'preferred_age_range', 'career_preference', 'education_preference', 'denomination_preference', 'courtship_involvement', 'dowry']
    ELSE
      ARRAY['height', 'body_type', 'distinctive_features', 'baptized', 'virtue_status', 'pets', 'physical_appearance_importance', 'alcohol_consumption',
        'smoking_status', 'drug_usage', 'tattoos', 'piercings', 'father_relationship', 'mother_relationship', 'brothers_count', 'sisters_count',
        'sons_count', 'daughters_count', 'family_goals', 'wedding_ceremony_preference', 'wife_lastname_preference', 'marital_headship',
        'work_preference', 'divorce_beliefs']
      || CASE WHEN p->>'type' = 'lady' THEN
        ARRAY['chastity_preference', 'modesty_importance', 'enjoys_cooking_cleaning', 'homeschooling_preference', 'homemaker_importance',
          'provider_importance', 'wears_dresses', 'pregnancy', 'daycare_preference']
      ELSE ARRAY['knight_career', 'pornography_consumption'] END
    END
  ) key
  WHERE btrim(coalesce(p->>key, '')) IN ('', '[]');
$$;

CREATE OR REPLACE FUNCTION public.mark_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  NEW.founder := EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = NEW.id AND a.founder);
  NEW.complete := cardinality(public.unanswered(to_jsonb(NEW))) = 0;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER mark_profile BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.mark_profile();
UPDATE public.profiles SET type = type;

-- People I already have something with stay visible to me, even if they later
-- clear an answer. Otherwise a conversation would lose its name and photo.
CREATE OR REPLACE FUNCTION public.known_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE WHEN g.sender_id = auth.uid() THEN g.recipient_id ELSE g.sender_id END
  FROM public.gestures g WHERE auth.uid() IN (g.sender_id, g.recipient_id) AND g.status IN ('waiting', 'accepted');
$$;

DO $$ BEGIN
  CREATE POLICY "Hide unfinished profiles" ON public.profiles AS RESTRICTIVE
    FOR SELECT TO authenticated
    USING (complete OR founder OR id = (SELECT auth.uid()) OR id = ANY (ARRAY(SELECT public.known_ids())));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.guard_gesture() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;
  IF NEW.status IN ('waiting', 'accepted')
     AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id IN (NEW.sender_id, NEW.recipient_id) AND p.founder) THEN
    RAISE EXCEPTION 'The founder of Courtingly isn''t here for a match.';
  END IF;
  IF NEW.status = 'waiting' THEN
    IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.sender_id AND p.complete) THEN
      RAISE EXCEPTION 'Please finish your profile first. You can do that in Settings.';
    ELSIF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.recipient_id AND p.complete) THEN
      RAISE EXCEPTION 'This person is still finishing their profile.';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER guard_gesture BEFORE INSERT OR UPDATE ON public.gestures
  FOR EACH ROW EXECUTE FUNCTION public.guard_gesture();

NOTIFY pgrst, 'reload schema';
