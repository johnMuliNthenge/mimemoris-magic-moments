import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lightbulb, PartyPopper } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';

interface FirstWeekPromptCardProps {
  savedToday: boolean;
}

// One memory idea a day for a person's first 7 days, matching the in-app reminder.
export function FirstWeekPromptCard({ savedToday }: FirstWeekPromptCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  if (!user?.created_at) return null;

  const created = new Date(user.created_at);
  const startOfDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const day = Math.floor((startOfDay(new Date()) - startOfDay(created)) / 86400000) + 1;
  if (day < 1 || day > 7) return null;

  return (
    <Card className="border-primary/30 shadow-soft bg-primary/5">
      <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="p-3 rounded-xl bg-primary/10 w-fit">
          {savedToday ? <PartyPopper className="w-6 h-6 text-primary" /> : <Lightbulb className="w-6 h-6 text-primary" />}
        </div>
        <div className="flex-1">
          <p className="text-xs font-medium text-primary">{t('prompt_day', { day })}</p>
          {savedToday ? (
            <p className="font-semibold text-foreground">{t('prompt_card_done')}</p>
          ) : (
            <>
              <p className="font-semibold text-foreground">{t('prompt_card_title')}</p>
              <p className="text-sm text-muted-foreground">{t(`prompt_idea_${day}`)}</p>
            </>
          )}
        </div>
        {!savedToday && (
          <Button className="gradient-warm text-primary-foreground" onClick={() => navigate('/memories/new')}>
            {t('prompt_card_cta')}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
