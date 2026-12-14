import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { format, parseISO } from 'date-fns';
import { Clock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSubscription } from '@/hooks/useSubscription';
import { useAuth } from '@/hooks/useAuth';

const DISMISS_KEY = 'mm_trial_banner_hidden';
const today = () => new Date().toISOString().slice(0, 10);

// Shown across the app when a free trial or paid plan is about to end or has ended.
export function TrialBanner() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin } = useAuth();
  const { subscription, loading, isPlanActive, isOnTrial } = useSubscription();
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === today();
    } catch {
      return false;
    }
  });

  if (loading || hidden || isAdmin || !subscription || location.pathname.startsWith('/subscription')) return null;

  const end = subscription.current_period_end ? parseISO(subscription.current_period_end) : null;
  const active = isPlanActive();
  const trial = isOnTrial();
  const msLeft = end ? end.getTime() - Date.now() : Infinity;
  const daysLeft = Math.ceil(msLeft / 86400000);

  let message: string | null = null;
  let ended = false;
  if (!active) {
    ended = true;
    message = trial
      ? t('trial_banner_ended')
      : t('plan_banner_ended', { plan: subscription.plan.name });
  } else if (trial && daysLeft <= 2) {
    message = msLeft < 86400000 && end && end.toDateString() === new Date().toDateString()
      ? t('trial_banner_today')
      : t('trial_banner_soon', { count: Math.max(1, daysLeft) });
  } else if (!trial && end && daysLeft <= 3) {
    message = t('plan_banner_soon', { plan: subscription.plan.name, date: format(end, 'MMM d') });
  }
  if (!message) return null;

  const hide = () => {
    try {
      localStorage.setItem(DISMISS_KEY, today());
    } catch {
      /* ignore */
    }
    setHidden(true);
  };

  return (
    <div className={ended ? 'bg-destructive/10 border-b border-destructive/20' : 'bg-warning/10 border-b border-warning/20'}>
      <div className="container mx-auto px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <Clock className="w-4 h-4 shrink-0 text-foreground/70" />
        <span className="flex-1 min-w-[12rem] text-foreground">{message}</span>
        <div className="flex items-center gap-2">
          {trial && (
            <Button size="sm" variant="ghost" className="h-8" onClick={() => navigate('/dashboard?invite=1')}>
              {t('banner_invite')}
            </Button>
          )}
          <Button size="sm" className="h-8 gradient-warm text-primary-foreground" onClick={() => navigate('/subscription')}>
            {trial ? t('banner_pick_plan') : t('banner_renew')}
          </Button>
          {!ended && (
            <button type="button" onClick={hide} className="p-1 text-muted-foreground hover:text-foreground" aria-label={t('banner_dismiss')}>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
