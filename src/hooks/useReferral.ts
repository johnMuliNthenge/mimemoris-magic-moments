import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export type ReferralSummary = {
  code: string | null;
  joined: number;
  active: number;
  days_earned: number;
  memory_count: number;
};

export function inviteLinkFor(code: string) {
  return `${window.location.origin}/i/${code}`;
}

export function useReferral() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    if (!user) {
      setSummary(null);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase.rpc('my_referral_summary');
    if (!error && data) setSummary(data as unknown as ReferralSummary);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return {
    summary,
    loading,
    refetch,
    inviteLink: summary?.code ? inviteLinkFor(summary.code) : null,
  };
}
