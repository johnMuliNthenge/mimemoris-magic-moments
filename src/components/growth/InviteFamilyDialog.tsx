import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy, Check, Share2, MessageCircle, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { APP_NAME } from '@/config/brand';

interface InviteFamilyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inviteLink: string | null;
  firstMemory?: boolean;
}

export function InviteFamilyDialog({ open, onOpenChange, inviteLink, firstMemory }: InviteFamilyDialogProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const message = t('invite_message', {
    app: APP_NAME,
    link: inviteLink ?? '',
    defaultValue: `I'm saving our family memories on ${APP_NAME}. Join me and you get 14 days free: ${inviteLink ?? ''}`,
  });

  const copy = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: t('invite_copied', { defaultValue: 'Invite copied. Paste it in any chat.' }) });
    } catch {
      toast({ variant: 'destructive', title: t('invite_copy_failed', { defaultValue: 'Could not copy. Long-press the link to copy it.' }) });
    }
  };

  const shareNative = async () => {
    if (!inviteLink) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: APP_NAME, text: message });
      } catch {
        /* cancelled */
      }
    } else {
      copy();
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto w-12 h-12 rounded-full gradient-warm flex items-center justify-center mb-2">
            <Gift className="w-6 h-6 text-primary-foreground" />
          </div>
          <DialogTitle className="text-center">
            {firstMemory
              ? t('invite_title_first', { defaultValue: 'Your first memory is saved! Who else was there?' })
              : t('invite_title', { defaultValue: 'Invite your family' })}
          </DialogTitle>
          <DialogDescription className="text-center">
            {t('invite_reward_desc', {
              defaultValue:
                'They get 14 free days instead of 7. When they save their first memory, you get 7 more free days too.',
            })}
          </DialogDescription>
        </DialogHeader>

        {inviteLink ? (
          <div className="space-y-3">
            <Button asChild className="w-full gap-2 bg-[#25D366] hover:bg-[#1ebe5b] text-white">
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-5 h-5" />
                {t('invite_whatsapp', { defaultValue: 'Send on WhatsApp' })}
              </a>
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="gap-2" onClick={copy}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {t('invite_copy', { defaultValue: 'Copy link' })}
              </Button>
              <Button variant="outline" className="gap-2" onClick={shareNative}>
                <Share2 className="w-4 h-4" />
                {t('invite_share', { defaultValue: 'Share' })}
              </Button>
            </div>
            <p className="text-xs text-center text-muted-foreground break-all">{inviteLink}</p>
          </div>
        ) : (
          <p className="text-sm text-center text-muted-foreground">
            {t('invite_loading', { defaultValue: 'Getting your invite link...' })}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
