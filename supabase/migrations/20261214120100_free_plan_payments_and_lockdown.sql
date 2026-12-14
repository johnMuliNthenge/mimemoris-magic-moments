-- =====================================================================
-- 1. 7-day free trial, given to every user at sign-up.
--    After 7 days they need a paid plan to add memories; old memories stay.
-- =====================================================================
INSERT INTO public.subscription_plans (tier, name, price_monthly, daily_memory_limit, languages_limited, features, is_active)
VALUES ('free', 'Free trial', 0, 5, false,
        '["7 days free, no card needed", "5 memories per day", "All languages", "Text, photo, audio and video memories", "Your memories stay yours after the trial"]'::jsonb, true)
ON CONFLICT (tier) DO NOTHING;

-- Plan features said "per month" but limits are per day
UPDATE public.subscription_plans SET features = '["5 memories per day", "English only", "Text and photo memories"]'::jsonb WHERE tier = 'basic';
UPDATE public.subscription_plans SET features = '["10 memories per day", "All languages", "All memory types", "Basic collaboration"]'::jsonb WHERE tier = 'standard';
UPDATE public.subscription_plans SET features = '["20 memories per day", "All languages", "All memory types", "Unlimited collaboration", "AI mood analysis", "Priority support"]'::jsonb WHERE tier = 'premium';

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _free_plan uuid;
BEGIN
  INSERT INTO public.profiles (user_id, full_name, country, whatsapp_number, gender)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'country',
    NEW.raw_user_meta_data ->> 'whatsapp_number',
    NEW.raw_user_meta_data ->> 'gender'
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');

  SELECT id INTO _free_plan FROM public.subscription_plans WHERE tier = 'free' LIMIT 1;
  IF _free_plan IS NOT NULL THEN
    INSERT INTO public.user_subscriptions (user_id, plan_id, status, current_period_start, current_period_end, payment_provider)
    VALUES (NEW.id, _free_plan, 'active', now(), now() + interval '7 days', 'free')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- =====================================================================
-- 2. Payment bookkeeping columns
-- =====================================================================
ALTER TABLE public.subscription_plans ADD COLUMN IF NOT EXISTS price_kes numeric(10,2);
ALTER TABLE public.user_subscriptions ADD COLUMN IF NOT EXISTS payment_provider text;
ALTER TABLE public.user_subscriptions ADD COLUMN IF NOT EXISTS stripe_customer_id text;
ALTER TABLE public.user_subscriptions ADD COLUMN IF NOT EXISTS stripe_subscription_id text;
ALTER TABLE public.mpesa_transactions ADD COLUMN IF NOT EXISTS coupon_id uuid REFERENCES public.coupons(id);
ALTER TABLE public.mpesa_transactions ADD COLUMN IF NOT EXISTS paid_amount numeric;

-- Admin accounts (the owner) get Premium with no end date
INSERT INTO public.user_subscriptions (user_id, plan_id, status, current_period_start, current_period_end, payment_provider)
SELECT r.user_id, p.id, 'active', now(), NULL, 'admin'
FROM public.user_roles r
CROSS JOIN (SELECT id FROM public.subscription_plans WHERE tier = 'premium' LIMIT 1) p
WHERE r.role = 'admin'
  AND NOT EXISTS (SELECT 1 FROM public.user_subscriptions s WHERE s.user_id = r.user_id);

-- Backfill: every existing user without a plan starts a 7-day trial today
INSERT INTO public.user_subscriptions (user_id, plan_id, status, current_period_start, current_period_end, payment_provider)
SELECT u.id, p.id, 'active', now(), now() + interval '7 days', 'free'
FROM auth.users u
CROSS JOIN (SELECT id FROM public.subscription_plans WHERE tier = 'free' LIMIT 1) p
WHERE NOT EXISTS (SELECT 1 FROM public.user_subscriptions s WHERE s.user_id = u.id);

-- Only the payment functions (service role) create M-Pesa transactions
DROP POLICY IF EXISTS "Authenticated users can create mpesa transactions" ON public.mpesa_transactions;

-- Users no longer list coupons; validate_coupon checks one code at a time
DROP POLICY IF EXISTS "Auth users can view active coupons" ON public.coupons;

-- =====================================================================
-- 3. Lock down SECURITY DEFINER functions
-- =====================================================================

-- Admin-only: change a user's plan
CREATE OR REPLACE FUNCTION public.upsert_user_subscription(
  _user_id uuid,
  _plan_id uuid,
  _status text DEFAULT 'active',
  _period_end timestamptz DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can change subscriptions';
  END IF;

  INSERT INTO public.user_subscriptions (user_id, plan_id, status, current_period_start, current_period_end, payment_provider)
  VALUES (_user_id, _plan_id, _status, now(), _period_end, 'admin')
  ON CONFLICT (user_id) DO UPDATE SET
    plan_id = _plan_id,
    status = _status,
    current_period_start = now(),
    current_period_end = _period_end,
    payment_provider = 'admin',
    updated_at = now();
END;
$$;

-- Daily reset only works once a day has actually passed
CREATE OR REPLACE FUNCTION public.reset_daily_memory_count(_subscription_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.user_subscriptions
  SET memories_used_today = 0,
      last_memory_date = CURRENT_DATE,
      updated_at = now()
  WHERE id = _subscription_id
    AND user_id = auth.uid()
    AND (last_memory_date IS NULL OR last_memory_date < CURRENT_DATE);
END;
$$;

-- Server-only functions: no client may call them
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_system_notification FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.redeem_coupon(uuid, uuid, numeric, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.use_coupon(uuid) FROM PUBLIC, anon, authenticated;

-- Signed-in users only
DO $$
DECLARE
  fn text;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'create_social_link_token', 'redeem_social_link_token',
    'find_collaboration_by_otp', 'get_collaboration_details', 'join_collaboration_with_otp',
    'get_group_by_invite_code', 'join_group_by_invite_code',
    'increment_memory_usage', 'reset_daily_memory_count',
    'search_users_for_discovery', 'upsert_user_subscription', 'validate_coupon',
    'get_mpesa_public_status'
  ]
  LOOP
    EXECUTE (
      SELECT string_agg(format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon; GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role;',
                               p.oid::regprocedure, p.oid::regprocedure), ' ')
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = fn
    );
  END LOOP;
END $$;
