import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookHeart, Gift, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { setReferralCode } from '@/lib/attribution';
import { APP_NAME } from '@/config/brand';

type InviteInfo = { valid: boolean; inviter_first_name: string | null } | null;

export default function InvitePage() {
  const { t } = useTranslation();
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [info, setInfo] = useState<InviteInfo>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user) navigate('/dashboard', { replace: true });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    const clean = code.trim().toUpperCase().slice(0, 12);
    if (!clean) {
      setLoading(false);
      return;
    }
    setReferralCode(clean);
    supabase.rpc('get_invite_info', { _code: clean }).then(({ data }) => {
      setInfo((data as unknown as InviteInfo) ?? null);
      setLoading(false);
    });
  }, [code]);

  const name = info?.inviter_first_name;
  const signupHref = `/auth?mode=signup&ref=${encodeURIComponent(code.toUpperCase())}`;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-soft">
        <CardContent className="p-8 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-2xl gradient-warm flex items-center justify-center">
            <BookHeart className="w-8 h-8 text-primary-foreground" />
          </div>
          {loading ? (
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold text-foreground">
                {info?.valid
                  ? name
                    ? t('invite_page_title_named', { name, app: APP_NAME, defaultValue: '{{name}} invited you to {{app}}' })
                    : t('invite_page_title', { app: APP_NAME, defaultValue: "You're invited to {{app}}" })
                  : t('invite_page_title_plain', { app: APP_NAME, defaultValue: 'Welcome to {{app}}' })}
              </h1>
              <p className="text-muted-foreground">
                {t('invite_page_desc', {
                  defaultValue:
                    "Keep your family's memories in one private place: words, photos, voice notes and video.",
                })}
              </p>
              {info?.valid && (
                <div className="flex items-center justify-center gap-2 text-sm font-medium text-primary">
                  <Gift className="w-4 h-4" />
                  {t('invite_page_bonus', { defaultValue: '14 days free with this invite. No card needed.' })}
                </div>
              )}
              <Button asChild size="lg" className="w-full gradient-warm text-primary-foreground shadow-glow">
                <Link to={info?.valid ? signupHref : '/auth?mode=signup'}>
                  {t('invite_page_cta', { defaultValue: 'Join free' })}
                </Link>
              </Button>
              <Link to="/" className="block text-sm text-muted-foreground hover:text-foreground">
                {t('invite_page_learn', { app: APP_NAME, defaultValue: 'What is {{app}}?' })}
              </Link>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
