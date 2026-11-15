import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Sparkles } from 'lucide-react';
import { useSfx } from '@/hooks/useSfx';
import { cn } from '@/lib/utils';
import christmasTreeCompletedImg from '/christmas-tree-completed.jpg';

interface MerryChristmasDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MerryChristmasDialog = ({ isOpen, onClose }: MerryChristmasDialogProps) => {
  const { t } = useTranslation();
  const { play } = useSfx();

  useEffect(() => {
    if (isOpen) {
      play('legendaryReveal');
    }
  }, [isOpen, play]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="merry-christmas-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-300"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full max-w-sm sm:max-w-md rounded-3xl overflow-hidden",
          "bg-gradient-to-b from-[#1c0f05] via-[#2a1708] to-[#120803]",
          "border-2 border-amber-400/70 shadow-[0_0_60px_rgba(245,158,11,0.5)]",
          "p-6 text-white text-center flex flex-col items-center",
          "animate-in zoom-in-95 duration-400"
        )}
      >
        {/* Ambient Top Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 bg-gradient-to-b from-amber-400/30 to-transparent rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 border border-amber-400/40 text-amber-200 hover:text-white flex items-center justify-center transition-colors active:scale-95"
          aria-label={t('common.close', 'Fermer')}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Festive Golden Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-black tracking-widest uppercase mb-3 shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin" style={{ animationDuration: '6s' }} />
          <span>★ 25 DÉCEMBRE ★</span>
          <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin" style={{ animationDuration: '6s' }} />
        </div>

        {/* Main Title */}
        <h2
          id="merry-christmas-title"
          className="text-2xl sm:text-3xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 drop-shadow-[0_2px_12px_rgba(234,179,8,0.8)]"
        >
          {t('christmas.merryChristmas', '🎄 JOYEUX NOËL ! 🎅')}
        </h2>

        <p className="text-xs sm:text-sm text-amber-200/90 font-semibold mt-1">
          {t('christmas.merryChristmasSubtitle', 'Toutes les fenêtres du Calendrier ont été ouvertes !')}
        </p>

        {/* Completed Tree Image Preview */}
        <div className="relative my-4 w-full h-40 sm:h-48 rounded-2xl overflow-hidden border border-amber-400/40 shadow-xl group">
          <img
            src={christmasTreeCompletedImg}
            alt={t('christmas.treeAlt', 'Sapin de Noël FLIPZ')}
            className="w-full h-full object-cover select-none pointer-events-none transform group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-2 inset-x-2 flex items-center justify-center gap-1 text-[11px] font-bold text-amber-200 drop-shadow-md">
            <span>✨ 25 / 25 Cadeaux Récupérés ✨</span>
          </div>
        </div>

        {/* Congratulations Message */}
        <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed max-w-xs mb-5">
          {t('christmas.merryChristmasMessage', "Félicitations pour avoir complété le Calendrier de l'Avent FLIPZ ! Que la magie des fêtes illumine votre collection de cartes.")}
        </p>

        {/* Action Button: Admire the tree */}
        <button
          type="button"
          onClick={() => {
            play('navClick');
            onClose();
          }}
          className={cn(
            "w-full py-3 px-6 rounded-2xl font-black text-sm uppercase tracking-wider",
            "bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-amber-400",
            "text-amber-950 shadow-[0_6px_20px_rgba(245,158,11,0.5)] border border-amber-200/80",
            "active:scale-95 transition-all flex items-center justify-center gap-2"
          )}
        >
          <Sparkles className="w-4 h-4 text-amber-900" />
          <span>{t('christmas.admireTree', 'Admirer le Sapin 🌟')}</span>
        </button>
      </div>
    </div>
  );
};
