import { memo } from 'react';
import { Rarity, RARITY_CONFIG } from '@/types/card';
import { cn } from '@/lib/utils';
import { Sparkles, Star, Crown, Gem, Layers } from 'lucide-react';

export interface RarityTabItem {
  id: string;
  label: string;
  color?: string;
  icon?: React.ElementType | string;
  count: number;
  collected?: number;
}

interface RarityTabsProps {
  activeRarity: string;
  onRarityChange: (rarity: string) => void;
  counts?: Record<string, number>;
  collectedCounts?: Record<string, number>;
  customTabs?: RarityTabItem[];
}

const rarityIcons: Record<string, React.ElementType> = {
  all: Layers,
  common: Star,
  rare: Gem,
  epic: Sparkles,
  legendary: Crown,
};

const defaultRarities: (Rarity | 'all')[] = ['all', 'common', 'rare', 'epic', 'legendary'];

export const RarityTabs = memo(({ activeRarity, onRarityChange, counts, collectedCounts, customTabs }: RarityTabsProps) => {
  const tabs: RarityTabItem[] = customTabs && customTabs.length > 0
    ? customTabs
    : defaultRarities.map(rarity => {
        const config = rarity === 'all' ? null : RARITY_CONFIG[rarity as Rarity];
        const count = counts?.[rarity] ?? 0;
        const collected = collectedCounts?.[rarity];
        return {
          id: rarity,
          label: rarity === 'all' ? 'Toutes' : (config?.label ?? rarity),
          color: config?.color ?? 'hsl(45, 90%, 55%)',
          icon: rarityIcons[rarity] || Layers,
          count,
          collected,
        };
      });

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {tabs.map((tab) => {
        const isActive = activeRarity === tab.id;
        const activeColor = tab.color ?? 'hsl(45, 90%, 55%)';
        const Icon = typeof tab.icon !== 'string' ? tab.icon : null;
        const iconEmoji = typeof tab.icon === 'string' ? tab.icon : null;

        return (
          <button
            key={tab.id}
            data-tour={`rarity-tab-${tab.id}`}
            onClick={() => onRarityChange(tab.id)}
            className={cn(
              "flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-display font-semibold transition-all duration-300 border",
              isActive
                ? "shadow-lg scale-[1.02]"
                : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/60 hover:border-border"
            )}
            style={
              isActive
                ? {
                    borderColor: activeColor,
                    backgroundColor: `${activeColor}20`,
                    color: activeColor,
                    WebkitTextFillColor: activeColor,
                    boxShadow: `0 0 20px ${activeColor}30`,
                  }
                : undefined
            }
          >
            {Icon && (
              <Icon
                className="w-4 h-4"
                style={isActive ? { color: activeColor } : undefined}
              />
            )}
            {iconEmoji && (
              <span className="text-sm leading-none">{iconEmoji}</span>
            )}
            <span style={isActive ? { color: activeColor, WebkitTextFillColor: activeColor } : undefined}>
              {tab.label}
            </span>
            <span
              className={cn(
                "text-[10px] px-1.5 py-0.5 rounded-full font-medium",
                isActive ? "bg-white/20" : "bg-muted/50"
              )}
              style={isActive ? { color: activeColor, WebkitTextFillColor: activeColor } : undefined}
            >
              {tab.collected !== undefined ? `${tab.collected}/${tab.count}` : tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
});

RarityTabs.displayName = 'RarityTabs';
