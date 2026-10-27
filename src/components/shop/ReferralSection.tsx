import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useReferral, useClaimReferralReward } from '@/hooks/useReferral';
import { useActiveDailyBooster } from '@/hooks/useActiveDailyBooster';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Users, Gift, Share2, Copy, Check, Sparkles, Flame, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { GameCard } from '@/types/card';

export const ReferralSection: React.FC = () => {
  const { user } = useAuth();
  const { data: referralInfo, myReferralCode } = useReferral();
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const claimReward = useClaimReferralReward();

  const isHalloween = !!activeDailyBooster?.is_daily_replacement;
  const [inputCode, setInputCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [revealCards, setRevealCards] = useState<GameCard[]>([]);
  const [showReveal, setShowReveal] = useState(false);

  // Pré-remplir le code si présent dans l'URL ou localStorage
  useEffect(() => {
    const saved = localStorage.getItem('flipz_pending_referral_code');
    if (saved && !referralInfo?.hasClaimedReward) {
      setInputCode(saved);
    }
  }, [referralInfo?.hasClaimedReward]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(myReferralCode);
    setCopied(true);
    toast.success(`Votre code parrain ${myReferralCode} est copié !`);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const text = `Rejoins-moi sur FLIPZ ! Utilise mon code parrain ${myReferralCode} pour débloquer immédiatement ${isHalloween ? '5 cartes Halloween' : '15 cartes de bienvenue'} ! 🎁`;
    const url = `${window.location.origin}/auth?ref=${encodeURIComponent(myReferralCode)}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Parrainage FLIPZ Cards',
          text,
          url,
        });
        toast.success('Invitation partagée !');
        return;
      } catch (err: any) {
        if (err.name !== 'AbortError') console.warn(err);
      }
    }
    navigator.clipboard.writeText(`${text}\n${url}`);
    toast.success('Lien et code de parrainage copiés !');
  };

  const handleClaim = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputCode.trim()) {
      toast.error('Veuillez entrer un code de parrainage.');
      return;
    }

    try {
      const res = await claimReward.mutateAsync({ referralCode: inputCode.trim() });
      localStorage.removeItem('flipz_pending_referral_code');
      setRevealCards(res.cards);
      setShowReveal(true);
      toast.success(
        res.packType === 'halloween'
          ? '🎉 Pack de 5 cartes Halloween débloqué avec succès !'
          : '🎉 Pack de 15 cartes débloqué avec succès !'
      );
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors du déblocage de la récompense.');
    }
  };

  if (!user) return null;

  return (
    <>
      <Card className={cn(
        'w-full max-w-md mx-auto my-6 border backdrop-blur-md overflow-hidden transition-all duration-300',
        isHalloween
          ? 'border-orange-500/30 bg-gradient-to-br from-orange-950/30 via-card to-purple-950/20 shadow-[0_0_25px_rgba(249,115,22,0.15)]'
          : 'border-primary/25 bg-card/70 shadow-lg'
      )}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center border',
                isHalloween
                  ? 'bg-orange-500/20 border-orange-500/40 text-orange-400'
                  : 'bg-primary/15 border-primary/30 text-primary'
              )}>
                <Users className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  Programme de Parrainage
                  {isHalloween && (
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30">
                      🎃 Halloween
                    </span>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  {isHalloween
                    ? 'Offrez 5 cartes Halloween à chaque filleul parrainé !'
                    : 'Offrez 15 cartes normales de bienvenue à vos amis !'}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-1">
          {/* Mon code parrain */}
          <div className="p-3.5 rounded-xl bg-black/20 border border-white/5 space-y-2">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
              Votre Code Parrain Exclusif
            </span>
            <div className="flex items-center gap-2">
              <div className={cn(
                'flex-1 px-3 py-2 rounded-lg font-mono text-sm font-black tracking-wider text-center border',
                isHalloween
                  ? 'bg-orange-500/10 border-orange-500/30 text-orange-200'
                  : 'bg-primary/10 border-primary/25 text-primary'
              )}>
                {myReferralCode}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyCode}
                className="h-10 px-3 gap-1.5 text-xs shrink-0"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copié' : 'Copier'}
              </Button>
              <Button
                size="sm"
                onClick={handleShare}
                className={cn(
                  'h-10 px-3 gap-1.5 text-xs font-bold shrink-0',
                  isHalloween
                    ? 'bg-orange-600 hover:bg-orange-500 text-white'
                    : 'bg-primary hover:bg-primary/90 text-primary-foreground'
                )}
              >
                <Share2 className="w-4 h-4" />
                Partager
              </Button>
            </div>
          </div>

          {/* Formulaire pour entrer un code parrain (si pas encore réclamé) */}
          {!referralInfo?.hasClaimedReward ? (
            <form onSubmit={handleClaim} className="space-y-2 pt-2 border-t border-border/40">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                Vous avez été parrainé ?
              </span>
              <div className="flex items-center gap-2">
                <Input
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                  placeholder="Ex: FLIPZ-K9B2"
                  className="font-mono text-xs uppercase h-10 bg-background/50"
                  disabled={claimReward.isPending}
                />
                <Button
                  type="submit"
                  disabled={claimReward.isPending || !inputCode.trim()}
                  className={cn(
                    'h-10 px-4 text-xs font-bold gap-1.5 shrink-0',
                    isHalloween
                      ? 'bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 text-white'
                      : 'bg-gradient-to-r from-primary to-yellow-400 text-primary-foreground'
                  )}
                >
                  <Gift className="w-3.5 h-3.5" />
                  {claimReward.isPending ? 'Réception...' : `Recevoir mes ${isHalloween ? '5' : '15'} cartes`}
                </Button>
              </div>
            </form>
          ) : (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5 text-xs text-emerald-300 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Vous avez déjà récupéré vos cartes de bienvenue grâce à un parrain !</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Révélation des cartes gagnées */}
      {showReveal && (
        <PackRevealFlow
          isOpen={showReveal}
          cards={revealCards}
          onClose={() => {
            setShowReveal(false);
            setRevealCards([]);
          }}
          packName={isHalloween ? "Pack Parrainage Halloween (5 Cartes)" : "Pack Parrainage Bienvenue (15 Cartes)"}
        />
      )}
    </>
  );
};
