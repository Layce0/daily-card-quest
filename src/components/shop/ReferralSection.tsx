import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { useReferral, useClaimReferralReward } from '@/hooks/useReferral';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Gift, Share2, Copy, Check, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { PackRevealFlow } from '@/components/shop/PackRevealFlow';
import { GameCard } from '@/types/card';

export const ReferralSection: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: referralInfo, myReferralCode } = useReferral();
  const claimReward = useClaimReferralReward();

  const [inputCode, setInputCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [revealCards, setRevealCards] = useState<GameCard[]>([]);
  const [showReveal, setShowReveal] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('flipz_pending_referral_code');
    if (saved && !referralInfo?.hasClaimedReward) {
      setInputCode(saved);
    }
  }, [referralInfo?.hasClaimedReward]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(myReferralCode);
    setCopied(true);
    toast.success(t('referral.codeCopied'));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const text = t('referral.shareMessage', { code: myReferralCode });
    const url = `${window.location.origin}/auth?ref=${encodeURIComponent(myReferralCode)}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'FLIPZ Cards',
          text,
          url,
        });
        toast.success(t('referral.inviteSent'));
        return;
      } catch (err: any) {
        if (err.name !== 'AbortError') console.warn(err);
      }
    }
    navigator.clipboard.writeText(`${text}\n${url}`);
    toast.success(t('referral.linkCopied'));
  };

  const handleClaim = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputCode.trim()) return;

    try {
      const res = await claimReward.mutateAsync({ referralCode: inputCode.trim() });
      localStorage.removeItem('flipz_pending_referral_code');
      setRevealCards(res.cards);
      setShowReveal(true);
      toast.success(t('referral.packUnlocked'));
    } catch (err: any) {
      toast.error(err.message || t('referral.invalidCode'));
    }
  };

  if (!user) return null;

  const totalFriends = referralInfo?.totalReferrals || 0;

  return (
    <>
      <div className="w-full max-w-md mx-auto my-6 p-4 rounded-2xl bg-zinc-900/90 border border-white/10 text-white shadow-lg space-y-3">
        {/* En-tête simple */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-black flex items-center justify-center font-black">
              <Gift className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{t('referral.title')}</h3>
              <p className="text-[11px] text-zinc-400">{t('referral.subtitle')}</p>
            </div>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-amber-300">
            {totalFriends > 1
              ? t('referral.friendsCount_plural', { count: totalFriends })
              : t('referral.friendsCount', { count: totalFriends })}
          </span>
        </div>

        {/* Mon code parrain */}
        <div className="flex items-center gap-2 pt-1">
          <div className="flex-1 px-3 py-2 rounded-xl font-mono text-sm font-black tracking-wider text-center bg-black/40 border border-white/10 text-amber-300">
            {myReferralCode}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyCode}
            className="h-9 px-3 gap-1 text-xs border-white/15 bg-white/5 hover:bg-white/10 text-white cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t('referral.copied') : t('referral.copy')}</span>
          </Button>

          <Button
            size="sm"
            onClick={handleShare}
            className="h-9 px-3.5 gap-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-black cursor-pointer shadow-md"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t('referral.invite')}</span>
          </Button>
        </div>

        {/* Entrer un code parrain */}
        <div className="pt-2 border-t border-white/10">
          {!referralInfo?.hasClaimedReward ? (
            <form onSubmit={handleClaim} className="flex items-center gap-2">
              <Input
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                placeholder={t('referral.enterCodePlaceholder')}
                className="font-mono text-xs uppercase h-9 bg-black/40 border-white/10 text-white placeholder-zinc-500"
                disabled={claimReward.isPending}
              />
              <Button
                type="submit"
                disabled={claimReward.isPending || !inputCode.trim()}
                className="h-9 px-3.5 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-black cursor-pointer shrink-0"
              >
                {t('referral.validate')}
              </Button>
            </form>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/20">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('referral.alreadyClaimed')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Révélation des 15 cartes */}
      {showReveal && (
        <PackRevealFlow
          isOpen={showReveal}
          cards={revealCards}
          onClose={() => {
            setShowReveal(false);
            setRevealCards([]);
          }}
          packName={t('referral.welcomePackTitle')}
        />
      )}
    </>
  );
};
