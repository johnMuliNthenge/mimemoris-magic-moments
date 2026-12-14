import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { motion } from 'framer-motion';
import { Crown, Calendar, Sparkles, Loader2, Gift } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useSubscription } from '@/hooks/useSubscription';
import { useStripeSubscription } from '@/hooks/useStripeSubscription';
import { cn } from '@/lib/utils';

// Shows the plan stored in the database, whichever way it was paid for
// (7-day trial, M-Pesa, card, or set by an admin).
export function SubscriptionStatusCard() {
  const navigate = useNavigate();
  const { subscription, loading, isPlanActive, isOnTrial, trialDaysLeft } = useSubscription();
  const { openCustomerPortal } = useStripeSubscription();

  const handleManageSubscription = async () => {
    try {
      const url = await openCustomerPortal();
      if (url) window.open(url, '_blank');
    } catch (error) {
      console.error('Error opening portal:', error);
    }
  };

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
        <Card className="border-border shadow-soft">
          <CardContent className="p-6 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  const active = isPlanActive();
  const trial = isOnTrial();
  const endDate = subscription?.current_period_end;
  const paidActive = active && !trial;

  let title = 'No plan yet';
  let detail = 'Pick a plan to start adding memories.';
  if (subscription && trial && active) {
    const days = trialDaysLeft();
    title = 'Free trial';
    detail = `${days} free ${days === 1 ? 'day' : 'days'} left${endDate ? `, until ${format(parseISO(endDate), 'MMMM d')}` : ''}.`;
  } else if (subscription && trial) {
    title = 'Free trial ended';
    detail = 'Pick a plan to keep adding memories. Everything you saved is still here.';
  } else if (subscription && active) {
    title = subscription.plan.name;
    detail = endDate ? `Paid until ${format(parseISO(endDate), 'MMMM d, yyyy')}` : 'Active';
  } else if (subscription) {
    title = `${subscription.plan.name} ended`;
    detail = 'Renew to keep adding memories. Everything you saved is still here.';
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
      <Card className={cn(
        "border-border shadow-soft overflow-hidden",
        paidActive && "border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5"
      )}>
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className={cn("p-3 rounded-xl", active ? "bg-primary/10" : "bg-muted")}>
                {paidActive ? (
                  <Crown className="w-6 h-6 text-primary" />
                ) : trial && active ? (
                  <Gift className="w-6 h-6 text-primary" />
                ) : (
                  <Sparkles className="w-6 h-6 text-muted-foreground" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-lg">{title}</h3>
                  {active && (
                    <Badge variant="secondary" className="bg-primary/10 text-primary border-0">
                      Active
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                  {endDate && active && <Calendar className="w-4 h-4" />}
                  <span>{detail}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {paidActive && subscription?.payment_provider === 'stripe' ? (
                <Button variant="outline" size="sm" onClick={handleManageSubscription}>
                  Manage
                </Button>
              ) : !paidActive ? (
                <Button size="sm" className="gradient-warm text-primary-foreground" onClick={() => navigate('/subscription')}>
                  {trial && active ? 'See plans' : 'Pick a plan'}
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
