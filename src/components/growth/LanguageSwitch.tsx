import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const OPTIONS = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'sw', label: 'SW', name: 'Kiswahili' },
];

// Quick English / Kiswahili toggle. Settings still has the full language list.
export function LanguageSwitch({ className }: { className?: string }) {
  const { i18n, t } = useTranslation();
  const { user } = useAuth();
  const current = (i18n.resolvedLanguage || i18n.language || 'en').slice(0, 2);

  const change = async (code: string) => {
    if (code === current) return;
    await i18n.changeLanguage(code);
    if (user) {
      await supabase.from('profiles').update({ preferred_language: code }).eq('user_id', user.id);
    }
  };

  return (
    <div
      role="group"
      aria-label={t('language_label', { defaultValue: 'Language' })}
      className={cn('inline-flex rounded-full border border-border bg-card p-0.5 text-xs font-semibold', className)}
    >
      {OPTIONS.map((o) => (
        <button
          key={o.code}
          type="button"
          title={o.name}
          aria-pressed={current === o.code}
          onClick={() => change(o.code)}
          className={cn(
            'px-2.5 py-1 rounded-full transition-colors',
            current === o.code ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
