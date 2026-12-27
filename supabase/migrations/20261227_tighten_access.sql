-- Closes three gaps in who can read and change data. Safe to run more than once.

BEGIN;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 1. Profiles were readable by anyone, without an account.
--    Now only signed-in people can read them.
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can view other profiles" ON public.profiles;
DROP POLICY IF EXISTS "Signed-in members can view profiles" ON public.profiles;
CREATE POLICY "Signed-in members can view profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

-- 2. Anyone could create a profile under someone else's id.
--    "Users can create their own profile" stays, and allows only your own.
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can create their own profile" ON public.profiles;
CREATE POLICY "Users can create their own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- 3. Recipients could rewrite messages they received. Marking messages read
--    goes through mark_conversation_read(), so nothing needs this.
DROP POLICY IF EXISTS "Recipients can mark messages as read" ON public.messages;

COMMIT;
