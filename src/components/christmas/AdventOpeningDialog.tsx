import { useState, useEffect } from 'react';
import { X, Gift, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AdventDoor } from '@/hooks/useAdventCalendar';
import { getRewardLabel, getRewardEmoji } from '@/hooks/useAdventCalendar';
import { cn } from '@/lib/utils';

interface AdventOpeningDialogProps {
  door: AdventDoor | null;
  onClose: () => void;
  onClaim: (day: number) => Promise<void>;
  isClaiming: boolean;
}

export const AdventOpeningDialog = ({ door, onClose, onClaim, isClaiming }: AdventOpeningDialogProps) => {
  const [phase, setPhase] = useState<'shake' | 'open' | 'reward'>('shake');

  useEffect(() => {
    if (!door) return;
    setPhase('shake');
    const t1 = setTimeout(() => setPhase('open'), 800);
    const t2 = setTimeout(() => setPhase('reward'), 1500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [door?.day]);

  if (!door) return null;

  const isGrand = door.day === 25;
  const emoji = getRewardEmoji(door.reward);
  const label = getRewardLabel(door.reward);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-md transition-opacity" 
        onClick={onClose} 
      />

      {/* Dialog */}
      <div
        className={cn(
          'relative z-10 w-full max-w-sm rounded-3xl border-2 p-6 flex flex-col items-center gap-4 text-center shadow-2xl animate-in zoom-in-95 duration-300',
          isGrand
            ? 'bg-gradient-to-b from-red-900 via-red-800 to-amber-900 border-yellow-400 shadow-[0_0_40px_rgba(251,191,36,0.4)]'
            : 'bg-gradient-to-b from-slate-900 to-red-950 border-red-500/50'
        )}
      >
        {/* Close */}
        <button 
          onClick={onClose} 
          className="absolute top-3 right-3 text-white/50 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Day badge */}
        <div
          className={cn(
            'px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest shadow-sm',
            isGrand ? 'bg-yellow-400 text-red-950 border border-yellow-300' : 'bg-red-600/40 text-red-200 border border-red-500/30'
          )}
        >
          {isGrand ? '🎅 25 Décembre' : `🎄 ${door.day} Décembre`}
        </div>

        {/* Gift animation */}
        <div className="relative py-2 min-h-[96px] flex items-center justify-center">
          {phase === 'shake' && (
            <div className="text-7xl animate-bounce">
              🎁
            </div>
          )}
          {phase === 'open' && (
            <div className="text-7xl animate-pulse scale-110 transition-transform">
              🎊
            </div>
          )}
          {phase === 'reward' && (
            <div
              className={cn(
                'text-7xl animate-in zoom-in-75 duration-300',
                isGrand && 'drop-shadow-[0_0_25px_rgba(251,191,36,0.9)] animate-pulse'
              )}
            >
              {emoji}
            </div>
          )}
        </div>

        {/* Reward text */}
        {phase === 'reward' && (
          <div className="flex flex-col items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <p className="text-xs font-bold text-red-300 uppercase tracking-wider">Cadeau du jour</p>
            <p
              className={cn(
                'text-lg font-black',
                isGrand ? 'text-yellow-300 drop-shadow-sm' : 'text-white'
              )}
            >
              {label}
            </p>
            {door.reward.message && (
              <p className="text-xs text-red-200/90 italic max-w-xs">{door.reward.message}</p>
            )}

            {/* Reward details pills */}
            <div className="flex flex-wrap justify-center gap-1.5 mt-1">
              {door.reward.pack && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-green-500/20 text-green-300 border border-green-500/30">
                  🎄 {door.reward.pack.cardCount} cartes Noël · luck ×{door.reward.pack.luck}
                </span>
              )}
              {door.reward.booster && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  📦 {door.reward.booster.name}
                </span>
              )}
              {door.reward.potion && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  ⚗️ {door.reward.potion.name}
                </span>
              )}
              {door.reward.shields && door.reward.shields > 0 && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  🛡️ {door.reward.shields} Bouclier{door.reward.shields > 1 ? 's' : ''}
                </span>
              )}
              {door.reward.badge && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">
                  🏅 {door.reward.badge}
                </span>
              )}
            </div>
          </div>
        )}

        {/* CTA */}
        {phase === 'reward' && (
          <div className="w-full pt-1 animate-in fade-in duration-300">
            <Button
              onClick={() => onClaim(door.day)}
              disabled={isClaiming}
              className={cn(
                'w-full h-12 font-black text-sm rounded-2xl select-none shadow-lg active:scale-95 transition-all',
                isGrand
                  ? 'bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 hover:brightness-110 text-red-950 border-2 border-yellow-300 shadow-[0_4px_15px_rgba(251,191,36,0.5)]'
                  : 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-400 hover:to-red-500 text-white border border-red-400/30'
              )}
            >
              {isClaiming ? (
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 animate-spin" /> Récupération...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Gift className="w-4 h-4" /> Récupérer mon cadeau !
                </span>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
