-- Add a free tier. Kept in its own migration because a new enum value
-- can't be used in the same transaction that adds it.
ALTER TYPE public.subscription_tier ADD VALUE IF NOT EXISTS 'free' BEFORE 'basic';
