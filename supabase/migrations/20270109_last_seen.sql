-- The members list also says when each person was last here. A visit renews
-- their sign-in about once an hour, so this is newer than their last sign-in.
CREATE OR REPLACE FUNCTION public.admin_people() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
  END IF;
  RETURN (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', u.id, 'email', u.email, 'created_at', u.created_at, 'confirmed', u.email_confirmed_at IS NOT NULL,
      'last_seen', greatest(u.last_sign_in_at, (SELECT max(greatest(x.created_at, x.refreshed_at AT TIME ZONE 'UTC')) FROM auth.sessions x WHERE x.user_id = u.id)),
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
