-- Growth: where sign-ups come from, referral codes and rewards, first-week
-- reminders, and an admin summary.

-- 1. Where each sign-up came from (admins only)
CREATE TABLE IF NOT EXISTS public.signup_attribution (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  source text, medium text, campaign text, content text,
  referrer text, landing_path text, ref_code text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.signup_attribution ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view signup attribution" ON public.signup_attribution
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 2. One invite code per person
CREATE TABLE IF NOT EXISTS public.referral_codes (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own referral code" ON public.referral_codes
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 3. Who invited whom
CREATE TABLE IF NOT EXISTS public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inviter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invitee_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  activated_at timestamptz,
  rewarded_at timestamptz
);
CREATE INDEX IF NOT EXISTS referrals_inviter_idx ON public.referrals(inviter_id);
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view referrals" ON public.referrals
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.gen_referral_code()
RETURNS text LANGUAGE plpgsql VOLATILE SET search_path TO 'public' AS $$
DECLARE
  _alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  _code text;
  i int;
BEGIN
  LOOP
    _code := '';
    FOR i IN 1..6 LOOP
      _code := _code || substr(_alphabet, 1 + floor(random() * length(_alphabet))::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.referral_codes WHERE code = _code);
  END LOOP;
  RETURN _code;
END;
$$;
REVOKE ALL ON FUNCTION public.gen_referral_code() FROM PUBLIC, anon, authenticated;

INSERT INTO public.referral_codes (user_id, code)
SELECT u.id, public.gen_referral_code() FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.referral_codes r WHERE r.user_id = u.id);

-- 4. Sign-up trigger: profile, role, 7-day trial, invite code, source, referral
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _free_plan uuid;
  _meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  _ref text := upper(left(NULLIF(trim(_meta ->> 'ref'), ''), 12));
  _inviter uuid;
  _lang text := left(NULLIF(_meta ->> 'language', ''), 5);
BEGIN
  INSERT INTO public.profiles (user_id, full_name, country, whatsapp_number, gender, preferred_language)
  VALUES (
    NEW.id,
    _meta ->> 'full_name',
    _meta ->> 'country',
    _meta ->> 'whatsapp_number',
    _meta ->> 'gender',
    CASE WHEN _lang IN ('en','sw','fr','es','it','zh') THEN _lang ELSE NULL END
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');

  INSERT INTO public.referral_codes (user_id, code)
  VALUES (NEW.id, public.gen_referral_code())
  ON CONFLICT (user_id) DO NOTHING;

  IF _ref IS NOT NULL THEN
    SELECT user_id INTO _inviter FROM public.referral_codes WHERE code = _ref;
    IF _inviter = NEW.id THEN _inviter := NULL; END IF;
  END IF;

  SELECT id INTO _free_plan FROM public.subscription_plans WHERE tier = 'free' LIMIT 1;
  IF _free_plan IS NOT NULL THEN
    -- Invited people get 7 extra free days (14 in total)
    INSERT INTO public.user_subscriptions (user_id, plan_id, status, current_period_start, current_period_end, payment_provider)
    VALUES (NEW.id, _free_plan, 'active', now(),
            now() + CASE WHEN _inviter IS NOT NULL THEN interval '14 days' ELSE interval '7 days' END,
            'free')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  IF _inviter IS NOT NULL THEN
    INSERT INTO public.referrals (inviter_id, invitee_id)
    VALUES (_inviter, NEW.id)
    ON CONFLICT (invitee_id) DO NOTHING;
  END IF;

  INSERT INTO public.signup_attribution (user_id, source, medium, campaign, content, referrer, landing_path, ref_code)
  VALUES (
    NEW.id,
    left(lower(NULLIF(_meta ->> 'utm_source', '')), 100),
    left(lower(NULLIF(_meta ->> 'utm_medium', '')), 100),
    left(NULLIF(_meta ->> 'utm_campaign', ''), 100),
    left(NULLIF(_meta ->> 'utm_content', ''), 100),
    left(NULLIF(_meta ->> 'referrer', ''), 200),
    left(NULLIF(_meta ->> 'landing_path', ''), 200),
    CASE WHEN _inviter IS NOT NULL THEN _ref ELSE NULL END
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$function$;

-- 5. Reward the inviter when the invited person saves a first memory:
--    7 more days on a free trial or M-Pesa plan, up to 8 times.
CREATE OR REPLACE FUNCTION public.reward_referral_on_first_memory()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _ref record;
  _rewarded int;
  _name text;
BEGIN
  SELECT * INTO _ref FROM public.referrals
   WHERE invitee_id = NEW.user_id AND activated_at IS NULL
   FOR UPDATE;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  UPDATE public.referrals SET activated_at = now() WHERE id = _ref.id;

  SELECT count(*) INTO _rewarded FROM public.referrals
   WHERE inviter_id = _ref.inviter_id AND rewarded_at IS NOT NULL;
  IF _rewarded >= 8 THEN
    RETURN NEW;
  END IF;

  UPDATE public.user_subscriptions
     SET current_period_end = GREATEST(COALESCE(current_period_end, now()), now()) + interval '7 days',
         status = 'active',
         updated_at = now()
   WHERE user_id = _ref.inviter_id
     AND payment_provider IN ('free', 'mpesa')
     AND current_period_end IS NOT NULL;

  IF FOUND THEN
    UPDATE public.referrals SET rewarded_at = now() WHERE id = _ref.id;
    SELECT COALESCE(NULLIF(split_part(full_name, ' ', 1), ''), 'Someone you invited')
      INTO _name FROM public.profiles WHERE user_id = NEW.user_id;
    PERFORM public.create_system_notification(
      _ref.inviter_id, 'referral_reward',
      COALESCE(_name, 'Someone you invited') || ' joined and saved a first memory. You got 7 more free days.',
      NEW.user_id, NULL);
  END IF;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.reward_referral_on_first_memory() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER reward_referral_on_first_memory
  AFTER INSERT ON public.memories
  FOR EACH ROW EXECUTE FUNCTION public.reward_referral_on_first_memory();

-- 6. What the app shows the signed-in person about their invites
CREATE OR REPLACE FUNCTION public.my_referral_summary()
RETURNS json
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT json_build_object(
    'code', (SELECT code FROM public.referral_codes WHERE user_id = auth.uid()),
    'joined', (SELECT count(*) FROM public.referrals WHERE inviter_id = auth.uid()),
    'active', (SELECT count(*) FROM public.referrals WHERE inviter_id = auth.uid() AND activated_at IS NOT NULL),
    'days_earned', 7 * (SELECT count(*) FROM public.referrals WHERE inviter_id = auth.uid() AND rewarded_at IS NOT NULL),
    'memory_count', (SELECT count(*) FROM public.memories WHERE user_id = auth.uid())
  )
  WHERE auth.uid() IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.my_referral_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_referral_summary() TO authenticated;

-- First name of the person behind an invite code, for the invite page
CREATE OR REPLACE FUNCTION public.get_invite_info(_code text)
RETURNS json
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT json_build_object(
    'valid', true,
    'inviter_first_name', NULLIF(split_part(p.full_name, ' ', 1), '')
  )
  FROM public.referral_codes r
  LEFT JOIN public.profiles p ON p.user_id = r.user_id
  WHERE r.code = upper(left(trim(_code), 12));
$$;
REVOKE ALL ON FUNCTION public.get_invite_info(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_invite_info(text) TO anon, authenticated;

-- 7. Admin growth summary
CREATE OR REPLACE FUNCTION public.admin_growth_stats(_days int DEFAULT 30)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _since timestamptz := now() - make_interval(days => GREATEST(1, LEAST(_days, 365)));
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admins only';
  END IF;
  RETURN json_build_object(
    'total_users', (SELECT count(*) FROM auth.users),
    'signups', (SELECT count(*) FROM auth.users WHERE created_at >= _since),
    'activated', (SELECT count(DISTINCT u.id) FROM auth.users u JOIN public.memories m ON m.user_id = u.id WHERE u.created_at >= _since),
    'with_3_memories', (SELECT count(*) FROM (SELECT u.id FROM auth.users u JOIN public.memories m ON m.user_id = u.id WHERE u.created_at >= _since GROUP BY u.id HAVING count(*) >= 3) t),
    'referred', (SELECT count(*) FROM public.referrals WHERE created_at >= _since),
    'paying', (SELECT count(*) FROM public.user_subscriptions WHERE payment_provider IN ('stripe','mpesa') AND status = 'active' AND (current_period_end IS NULL OR current_period_end > now())),
    'by_source', (
      SELECT COALESCE(json_agg(row_to_json(s) ORDER BY s.signups DESC), '[]'::json) FROM (
        SELECT COALESCE(a.source, CASE WHEN a.ref_code IS NOT NULL THEN 'invite' ELSE 'direct' END) AS source,
               count(*) AS signups,
               count(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.memories m WHERE m.user_id = u.id)) AS activated
          FROM auth.users u
          LEFT JOIN public.signup_attribution a ON a.user_id = u.id
         WHERE u.created_at >= _since
         GROUP BY 1
      ) s
    ),
    'by_day', (
      SELECT COALESCE(json_agg(row_to_json(d) ORDER BY d.day), '[]'::json) FROM (
        SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, count(*) AS signups
          FROM auth.users WHERE created_at >= _since GROUP BY 1
      ) d
    )
  );
END;
$$;
REVOKE ALL ON FUNCTION public.admin_growth_stats(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_growth_stats(int) TO authenticated;

-- 8. First-week reminders: once a day, people in their first 7 days who
--    haven't saved a memory today get one friendly in-app prompt.
CREATE OR REPLACE FUNCTION public.send_first_week_prompts()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _ideas text[] := ARRAY[
    'Day 1: save one photo from this week and say why it matters.',
    'Day 2: record a 30-second voice note about your day.',
    'Day 3: write down something funny someone in your family said.',
    'Day 4: save a photo of a meal you love and who cooked it.',
    'Day 5: ask an older relative for one story and save it in their words.',
    'Day 6: save a memory about a place that feels like home.',
    'Day 7: look back at your week of memories and add one more for today.'
  ];
  _n integer := 0;
  r record;
BEGIN
  FOR r IN
    SELECT u.id, LEAST(7, GREATEST(1, (CURRENT_DATE - u.created_at::date) + 1)) AS day_no
      FROM auth.users u
     WHERE u.created_at >= now() - interval '7 days'
       AND NOT EXISTS (SELECT 1 FROM public.memories m WHERE m.user_id = u.id AND m.created_at::date = CURRENT_DATE)
       AND NOT EXISTS (SELECT 1 FROM public.notifications n WHERE n.user_id = u.id AND n.type = 'memory_prompt' AND n.created_at::date = CURRENT_DATE)
  LOOP
    PERFORM public.create_system_notification(r.id, 'memory_prompt', _ideas[r.day_no], NULL, NULL);
    _n := _n + 1;
  END LOOP;
  RETURN _n;
END;
$$;
REVOKE ALL ON FUNCTION public.send_first_week_prompts() FROM PUBLIC, anon, authenticated;

-- 15:00 UTC is 6 PM in Nairobi
SELECT cron.schedule('first-week-memory-prompts', '0 15 * * *', $$SELECT public.send_first_week_prompts();$$);
