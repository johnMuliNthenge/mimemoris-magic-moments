import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface SubscriptionPlan {
  id: string;
  tier: 'free' | 'basic' | 'standard' | 'premium';
  name: string;
  price_monthly: number;
  price_kes?: number | null;
  daily_memory_limit: number;
  languages_limited: boolean;
  features: string[];
  is_active: boolean;
  stripe_price_id?: string;
  stripe_product_id?: string;
}

interface UserSubscription {
  id: string;
  user_id: string;
  plan_id: string;
  status: string;
  current_period_start: string;
  current_period_end: string | null;
  memories_used_today: number;
  last_memory_date: string;
  payment_provider?: string | null;
  plan: SubscriptionPlan;
}

export function useSubscription() {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPlans();
  }, []);

  useEffect(() => {
    if (user) {
      fetchSubscription();
    } else {
      setSubscription(null);
      setLoading(false);
    }
  }, [user]);

  const fetchPlans = async () => {
    const { data } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('price_monthly', { ascending: true });

    if (data) {
      setPlans(data.map(plan => ({
        ...plan,
        features: Array.isArray(plan.features) ? plan.features : JSON.parse(plan.features as string || '[]')
      })) as SubscriptionPlan[]);
    }
  };

  const fetchSubscription = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('user_subscriptions')
      .select(`
        *,
        plan:subscription_plans(*)
      `)
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) {
      // Check if we need to reset daily count (new day)
      const today = new Date().toISOString().split('T')[0];
      const lastDate = data.last_memory_date;
      
      if (lastDate !== today) {
        // Reset daily count for new day using secure RPC
        await supabase.rpc('reset_daily_memory_count', { _subscription_id: data.id });
        
        data.memories_used_today = 0;
        data.last_memory_date = today;
      }

      setSubscription({
        ...data,
        plan: {
          ...data.plan,
          features: Array.isArray(data.plan.features) ? data.plan.features : JSON.parse(data.plan.features as string || '[]')
        }
      } as UserSubscription);
    }
    setLoading(false);
  };

  // A plan counts while it is active and its end date (if any) is in the future.
  const isPlanActive = () => {
    if (!subscription || subscription.status !== 'active') return false;
    if (!subscription.current_period_end) return true;
    return new Date(subscription.current_period_end).getTime() > Date.now();
  };

  const isOnTrial = () => subscription?.plan?.tier === 'free';

  const trialDaysLeft = () => {
    if (!isOnTrial() || !subscription?.current_period_end) return 0;
    const ms = new Date(subscription.current_period_end).getTime() - Date.now();
    return Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)));
  };

  // Why the user can't add a memory right now, if they can't
  const blockReason = (): 'no_plan' | 'trial_ended' | 'plan_ended' | 'daily_limit' | null => {
    if (!subscription) return 'no_plan';
    if (!isPlanActive()) return isOnTrial() ? 'trial_ended' : 'plan_ended';
    if (subscription.memories_used_today >= subscription.plan.daily_memory_limit) return 'daily_limit';
    return null;
  };

  const canCreateMemory = () => blockReason() === null;

  const remainingMemories = () => {
    if (!subscription || !isPlanActive()) return 0;
    return Math.max(0, subscription.plan.daily_memory_limit - subscription.memories_used_today);
  };

  return {
    subscription,
    plans,
    loading,
    canCreateMemory,
    remainingMemories,
    blockReason,
    isPlanActive,
    isOnTrial,
    trialDaysLeft,
    refetch: fetchSubscription,
  };
}
