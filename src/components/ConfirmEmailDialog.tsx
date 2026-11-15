import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Mail, CheckCircle, RefreshCw, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface ConfirmEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
  onReadyToLogin?: () => void;
}

export const ConfirmEmailDialog = ({
  open,
  onOpenChange,
  email,
  onReadyToLogin,
}: ConfirmEmailDialogProps) => {
  const { t } = useTranslation();
  const { resendConfirmationEmail } = useAuth();
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (cooldown > 0 || !email) return;
    setIsResending(true);
    try {
      const { error } = await resendConfirmationEmail(email);
      if (error) {
        toast.error(error.message || "Impossible de renvoyer l'email.");
      } else {
        toast.success(t('confirmEmail.emailSentToast'));
        setCooldown(60);
      }
    } catch {
      toast.error(t('confirmEmail.emailSendError'));
    } finally {
      setIsResending(false);
    }
  };

  const handleSwitchToLogin = () => {
    onOpenChange(false);
    onReadyToLogin?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center mb-2">
            <Mail className="w-6 h-6 text-primary" />
          </div>
          <DialogTitle className="text-center font-display text-xl">
            {t('confirmEmail.title')}
          </DialogTitle>
          <DialogDescription className="text-center text-sm pt-1">
            {t('confirmEmail.desc')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div className="p-3 rounded-xl bg-card border border-border text-center">
            <span className="font-mono text-sm font-bold text-foreground break-all">
              {email}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200/90 text-xs leading-relaxed space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{t('confirmEmail.whyPasswordWrong')}</span>
            </div>
            <p>
              {t('confirmEmail.explanation')}
            </p>
            <p className="text-[11px] text-amber-200/70 pt-0.5">
              {t('confirmEmail.spamHint')}
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleResend}
              disabled={isResending || cooldown > 0}
              className="w-full text-xs font-semibold gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
              {cooldown > 0 ? t('confirmEmail.resendIn', { seconds: cooldown }) : t('confirmEmail.resendButton')}
            </Button>

            <Button
              type="button"
              variant="gold"
              onClick={handleSwitchToLogin}
              className="w-full font-bold"
            >
              <CheckCircle className="w-4 h-4 mr-1.5" />
              J'ai confirmé mon email / Se connecter
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
