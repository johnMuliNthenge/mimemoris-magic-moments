import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Gift, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useReferral } from '@/hooks/useReferral';
import { InviteFamilyDialog } from './InviteFamilyDialog';

export function InviteCard() {
  const { t } = useTranslation();
  const { summary, inviteLink } = useReferral();
  const [searchParams, setSearchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [firstMemory, setFirstMemory] = useState(false);

  // Opened straight after someone saves their first memory
  useEffect(() => {
    if (searchParams.get('invite')) {
      setFirstMemory(searchParams.get('invite') === 'first');
      setOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('invite');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  return (
    <>
      <Card className="border-border shadow-soft overflow-hidden">
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10 w-fit">
            <Gift className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-foreground">
              {t('invite_card_title', { defaultValue: 'Memories are better together' })}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('invite_card_desc', {
                defaultValue: 'Invite family. They get 14 free days, and you get 7 more for each one who saves a memory.',
              })}
            </p>
            {summary && summary.joined > 0 && (
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <Users className="w-3 h-3" />
                {t('invite_card_stats', {
                  joined: summary.joined,
                  days: summary.days_earned,
                  defaultValue: '{{joined}} joined, {{days}} free days earned',
                })}
              </p>
            )}
          </div>
          <Button
            className="gradient-warm text-primary-foreground"
            onClick={() => {
              setFirstMemory(false);
              setOpen(true);
            }}
          >
            {t('invite_button', { defaultValue: 'Invite family' })}
          </Button>
        </CardContent>
      </Card>
      <InviteFamilyDialog open={open} onOpenChange={setOpen} inviteLink={inviteLink} firstMemory={firstMemory} />
    </>
  );
}
