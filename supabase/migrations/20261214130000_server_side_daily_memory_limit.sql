-- Enforce the plan and the daily memory limit in the database, for every
-- new memory, whether it comes from the app, offline sync or the
-- WhatsApp/Telegram imports. The browser check stays only for nicer messages.

CREATE OR REPLACE FUNCTION public.enforce_memory_quota()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _sub record;
  _used integer;
BEGIN
  -- Admins are not limited
  IF public.has_role(NEW.user_id, 'admin'::app_role) THEN
    RETURN NEW;
  END IF;

  SELECT s.id, s.memories_used_today, s.last_memory_date, s.current_period_end,
         p.daily_memory_limit
    INTO _sub
    FROM public.user_subscriptions s
    JOIN public.subscription_plans p ON p.id = s.plan_id
   WHERE s.user_id = NEW.user_id
     AND s.status = 'active'
   ORDER BY s.created_at DESC
   LIMIT 1
   FOR UPDATE OF s;

  IF NOT FOUND OR (_sub.current_period_end IS NOT NULL AND _sub.current_period_end <= now()) THEN
    RAISE EXCEPTION 'MEMORY_PLAN_INACTIVE: Your free trial or plan has ended. Pick a plan to keep adding memories.'
      USING ERRCODE = 'P0001';
  END IF;

  _used := CASE
             WHEN _sub.last_memory_date IS NULL OR _sub.last_memory_date < CURRENT_DATE THEN 0
             ELSE COALESCE(_sub.memories_used_today, 0)
           END;

  IF _used >= _sub.daily_memory_limit THEN
    RAISE EXCEPTION 'MEMORY_DAILY_LIMIT: You have used all % memories for today. Come back tomorrow or pick a bigger plan.',
      _sub.daily_memory_limit
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.user_subscriptions
     SET memories_used_today = _used + 1,
         last_memory_date = CURRENT_DATE,
         updated_at = now()
   WHERE id = _sub.id;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_memory_quota() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS enforce_memory_quota ON public.memories;
CREATE TRIGGER enforce_memory_quota
  BEFORE INSERT ON public.memories
  FOR EACH ROW EXECUTE FUNCTION public.enforce_memory_quota();

-- The count now happens in the trigger. Keep this function so older copies
-- of the app that still call it keep working, but make it do nothing, so a
-- memory is never counted twice.
CREATE OR REPLACE FUNCTION public.increment_memory_usage(_subscription_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN;
END;
$$;
