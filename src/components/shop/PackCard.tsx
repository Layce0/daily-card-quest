import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PackConfig, formatPrice } from '@/types/pack';
import { cn } from '@/lib/utils';
import { Loader2, Sparkles, Zap, Crown } from 'lucide-react';
import packStandard5Img from '@/assets/pack-standard-5.png';
import packStandard10Img from '@/assets/pack-standard-10.png';
import packStandard20Img from '@/assets/pack-standard-20.png';
import packStandard50Img from '@/assets/pack-standard-50.png';
import packLucky5Img from '@/assets/pack-lucky-5.png';
import packLucky10Img from '@/assets/pack-lucky-10.png';
import packLucky20Img from '@/assets/pack-lucky-20.png';
import packLucky50Img from '@/assets/pack-lucky-50.png';
import packUltra5Img from '@/assets/pack-ultra-5.png';
import packUltra10Img from '@/assets/pack-ultra-10.png';
import packUltra20Img from '@/assets/pack-ultra-20.png';
import packUltra50Img from '@/assets/pack-ultra-50.png';
import packBoosterImg from '@/assets/pack-booster.png';
import packHalloween10Img from '@/assets/pack-halloween-10.png';
import packHalloween50Img from '@/assets/pack-halloween-50.png';
import { CHRISTMAS_BOOSTER_IMAGE_URL } from '@/lib/christmasBooster';

interface PackCardProps {
  pack: PackConfig;
  onPurchase: (packId: string) => void;
  isLoading: boolean;
  disabled?: boolean;
  localPrice?: string;
}

export const PackCard = memo(({ pack, onPurchase, isLoading, disabled, localPrice }: PackCardProps) => {
  const { t } = useTranslation();

  const getPackStyles = () => {
    switch (pack.type) {
      case 'lucky':
        return {
          container: 'bg-gradient-to-br from-[hsl(280,50%,18%)]/60 via-[hsl(260,40%,12%)]/60 to-[hsl(280,45%,15%)]/60 backdrop-blur-md',
          border: 'border-2 border-primary/40 hover:border-primary/70',
          glow: 'hover:shadow-[0_0_25px_rgba(234,179,8,0.25)]',
          iconGlow: 'drop-shadow-[0_0_12px_rgba(234,179,8,0.6)]',
          icon: Sparkles,
          badgeStyle: 'bg-primary/90 text-primary-foreground',
        };
      case 'ultra':
        return {
          container: 'bg-gradient-to-br from-[hsl(45,80%,25%)]/60 via-[hsl(280,50%,20%)]/60 to-[hsl(45,70%,20%)]/60 backdrop-blur-md',
          border: 'border-[3px] border-primary/70 hover:border-primary',
          glow: 'hover:shadow-[0_0_40px_rgba(234,179,8,0.5)]',
          iconGlow: 'drop-shadow-[0_0_20px_rgba(234,179,8,0.9)] animate-pulse',
          icon: Crown,
          badgeStyle: 'bg-gradient-to-r from-primary to-yellow-300 text-primary-foreground font-bold',
        };
      case 'noel': {
        const isNoelLucky = pack.multiplier > 1;
        return {
          container: 'bg-gradient-to-br from-[#7f1d1d]/80 via-[#1c1917]/80 to-[#14532d]/80 backdrop-blur-md',
          border: isNoelLucky
            ? 'border-2 border-amber-300 hover:border-amber-200 shadow-[0_0_20px_rgba(252,211,77,0.4)]'
            : 'border-2 border-red-500/80 hover:border-red-400 shadow-[0_0_15px_rgba(239,68,68,0.3)]',
          glow: 'hover:shadow-[0_0_35px_rgba(220,38,38,0.5)]',
          iconGlow: 'drop-shadow-[0_0_15px_rgba(234,179,8,0.8)] animate-pulse',
          icon: Sparkles,
          badgeStyle: 'bg-gradient-to-r from-red-600 via-amber-500 to-green-600 text-white font-black shadow-md',
        };
      }
      case 'halloween':
        const isHalloweenLucky = pack.multiplier > 1;
        return {
          container: 'bg-gradient-to-br from-[hsl(24,95%,16%)]/70 via-[hsl(275,80%,12%)]/70 to-[hsl(20,90%,10%)]/70 backdrop-blur-md',
          border: isHalloweenLucky
            ? 'border-2 border-amber-400/90 hover:border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.3)]'
            : 'border-2 border-orange-500/60 hover:border-orange-400',
          glow: isHalloweenLucky
            ? 'shadow-[0_0_20px_rgba(251,191,36,0.25)] hover:shadow-[0_0_35px_rgba(251,191,36,0.5)]'
            : 'hover:shadow-[0_0_35px_rgba(249,115,22,0.45)]',
          iconGlow: 'drop-shadow-[0_0_15px_rgba(249,115,22,0.8)] animate-pulse',
          icon: Sparkles,
          badgeStyle: 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black shadow-md',
        };

      default:
        return {
          container: 'bg-gradient-to-br from-[hsl(280,40%,12%)]/60 via-[hsl(260,30%,8%)]/60 to-[hsl(240,30%,10%)]/60 backdrop-blur-md',
          border: 'border border-muted/30 hover:border-muted/50',
          glow: 'hover:shadow-[0_0_15px_rgba(168,85,247,0.15)]',
          iconGlow: 'drop-shadow-[0_0_8px_rgba(234,179,8,0.4)]',
          icon: Zap,
          badgeStyle: 'bg-muted text-muted-foreground',
        };
    }
  };

  const getPackName = () => {
    switch (pack.type) {
      case 'lucky': return t('packs.lucky');
      case 'ultra': return t('packs.ultra');
      case 'noel': return pack.multiplier > 1 ? t('packs.noelX2') : t('packs.noel');
      case 'halloween': return pack.multiplier > 1 ? t('packs.halloweenX2') : t('packs.halloween');
      default: return t('packs.standard');
    }
  };

  const styles = useMemo(() => getPackStyles(), [pack.type, pack.multiplier]);
  const Icon = styles.icon;
  const displayPrice = localPrice ?? formatPrice(pack.price);

  return (
    <div
      className={cn(
        "winter-pack-card relative overflow-hidden rounded-xl transition-all duration-300 cursor-pointer group aspect-[3/4.2] sm:aspect-[3/4]",
        styles.container, styles.border, styles.glow,
        disabled && "opacity-50 cursor-not-allowed"
      )}
      data-pack-type={pack.type}
      onClick={() => !disabled && !isLoading && onPurchase(pack.id)}
    >
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_20%,rgba(0,0,0,0.3)_70%)]" />
        <div className="absolute top-4 left-4 w-8 h-8 border border-primary/20 rounded-full" />
        <div className="absolute top-4 right-4 w-8 h-8 border border-primary/20 rounded-full" />
        <div className="absolute bottom-4 left-4 w-8 h-8 border border-primary/20 rounded-full" />
        <div className="absolute bottom-4 right-4 w-8 h-8 border border-primary/20 rounded-full" />
      </div>

      <div className={cn(
        "absolute inset-0 flex justify-center",
        pack.isChristmas || pack.type === 'noel'
          ? "items-start pt-2 px-2"
          : (pack.isHalloween || pack.type === 'halloween')
            ? "items-start -mt-1"
            : "items-start -mt-8"
      )}>
        {pack.isChristmas || pack.type === 'noel' ? (
          <img
            src={CHRISTMAS_BOOSTER_IMAGE_URL}
            alt={t('packs.noel')}
            className="w-auto h-[60%] sm:h-[64%] object-contain drop-shadow-[0_0_22px_rgba(220,38,38,0.6)] transition-transform duration-300 group-hover:scale-105"
            draggable={false}
          />
        ) : pack.cardCount === 10 && (pack.isHalloween || pack.type === 'halloween') ? (
          <img src={packHalloween10Img} alt="Pack Halloween 10" className="w-80 h-auto object-contain drop-shadow-[0_0_18px_rgba(249,115,22,0.5)] transition-transform duration-300 group-hover:scale-105" draggable={false} />
        ) : pack.cardCount === 50 && (pack.isHalloween || pack.type === 'halloween') ? (
          <img src={packHalloween50Img} alt="Pack Halloween 50" className="w-80 h-auto object-contain drop-shadow-[0_0_18px_rgba(249,115,22,0.5)] transition-transform duration-300 group-hover:scale-105" draggable={false} />
        ) : (pack.isHalloween || pack.type === 'halloween') ? (
          <img src={packBoosterImg} alt="Pack Halloween" className="w-80 h-auto object-contain drop-shadow-[0_0_18px_rgba(249,115,22,0.5)] transition-transform duration-300 group-hover:scale-105" draggable={false} />
        ) : pack.id === 'standard_5' ? <img src={packStandard5Img} alt="Pack Standard 5" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(168,85,247,0.4)]" draggable={false} />
        : pack.id === 'standard_10' ? <img src={packStandard10Img} alt="Pack Standard 10" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(168,85,247,0.4)]" draggable={false} />
        : pack.id === 'standard_20' ? <img src={packStandard20Img} alt="Pack Standard 20" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(168,85,247,0.4)]" draggable={false} />
        : pack.id === 'standard_50' ? <img src={packStandard50Img} alt="Pack Standard 50" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(168,85,247,0.4)]" draggable={false} />
        : pack.id === 'lucky_5' ? <img src={packLucky5Img} alt="Pack Lucky 5" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(234,179,8,0.4)]" draggable={false} />
        : pack.id === 'lucky_10' ? <img src={packLucky10Img} alt="Pack Lucky 10" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(234,179,8,0.4)]" draggable={false} />
        : pack.id === 'lucky_20' ? <img src={packLucky20Img} alt="Pack Lucky 20" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(234,179,8,0.4)]" draggable={false} />
        : pack.id === 'lucky_50' ? <img src={packLucky50Img} alt="Pack Lucky 50" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(234,179,8,0.4)]" draggable={false} />
        : pack.id === 'ultra_5' ? <img src={packUltra5Img} alt="Pack Ultra 5" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(234,179,8,0.6)]" draggable={false} />
        : pack.id === 'ultra_10' ? <img src={packUltra10Img} alt="Pack Ultra 10" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(234,179,8,0.6)]" draggable={false} />
        : pack.id === 'ultra_20' ? <img src={packUltra20Img} alt="Pack Ultra 20" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(234,179,8,0.6)]" draggable={false} />
        : pack.id === 'ultra_50' ? <img src={packUltra50Img} alt="Pack Ultra 50" className="w-80 h-auto object-contain drop-shadow-[0_0_12px_rgba(234,179,8,0.6)]" draggable={false} />
        : (
          <div className={cn("w-16 h-16 rounded-full flex items-center justify-center", pack.type === 'ultra' && "bg-gradient-to-br from-primary/30 to-transparent")}>
            <Icon className={cn("w-10 h-10 text-primary", styles.iconGlow)} />
          </div>
        )}
      </div>

      {pack.multiplier > 1 && (
        <div className={cn(
          "absolute z-10",
          pack.isChristmas || pack.type === 'noel'
            ? "top-2 left-2"
            : "top-2.5 right-2.5"
        )}>
          <Badge className="bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-[10px] sm:text-[11px] px-2 py-0.5 border border-yellow-200/70 shadow-md flex items-center gap-1">
            <Sparkles className="w-3 h-3 fill-slate-950 text-slate-950 shrink-0" />
            <span>x{pack.multiplier} LUCK</span>
          </Badge>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-2.5 bg-gradient-to-t from-black via-black/90 to-transparent">
        <div className="text-center mb-1">
          <h3 className="font-display text-xs sm:text-sm font-bold truncate bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
            {getPackName()}
          </h3>
          <p className="text-[10px] sm:text-xs bg-gradient-to-r from-yellow-200/80 to-amber-300/80 bg-clip-text text-transparent">
            {pack.cardCount} {t('common.cards')}
          </p>
        </div>
        <Button
          variant={pack.type === 'halloween' ? 'halloween' : pack.type === 'ultra' ? 'gold' : pack.type === 'lucky' ? 'mystical' : 'secondary'}
          size="sm"
          className="w-full text-xs font-bold h-7 sm:h-8"
          disabled={isLoading || disabled}
        >
          {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : displayPrice}
        </Button>
      </div>

      {pack.type === 'ultra' && (
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      )}
    </div>
  );
});

PackCard.displayName = 'PackCard';
