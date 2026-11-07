import { useState, useEffect } from 'react';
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
        toast.success('Un nouvel email de confirmation a été envoyé !');
        setCooldown(60);
      }
    } catch {
      toast.error('Erreur lors de l\'envoi de l\'email.');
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
            Confirmez votre adresse email
          </DialogTitle>
          <DialogDescription className="text-center text-sm pt-1">
            Un email de confirmation vient d'être envoyé à :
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
              <span>Pourquoi mon mot de passe semblait incorrect ?</span>
            </div>
            <p>
              Votre compte et votre mot de passe sont bien enregistrés ! Mais tant que vous n'avez pas cliqué sur le lien de confirmation reçu par email, la connexion reste verrouillée par sécurité.
            </p>
            <p className="text-[11px] text-amber-200/70 pt-0.5">
              💡 Pensez à vérifier vos spams ou courriers indésirables.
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
              {cooldown > 0 ? `Renvoyer dans ${cooldown}s` : 'Renvoyer l\'email de confirmation'}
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
