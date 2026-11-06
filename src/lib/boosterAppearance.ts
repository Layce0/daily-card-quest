import type { CSSProperties } from 'react';
import { GameCard, RARITY_CONFIG } from '@/types/card';

export const isRarityColor = (value: unknown): value is string =>
  typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);

export const isChristmasRarity = (rarityName?: string | null): boolean => {
  if (!rarityName) return false;
  const lower = rarityName.toLowerCase();
  return lower === 'noël' || lower === 'noel' || lower === 'christmas';
};

export const specialRarityColor = (card: GameCard): string | null => {
  if (card.custom_rarity && isRarityColor(card.custom_rarity_color)) {
    return card.custom_rarity_color;
  }
  if (isChristmasRarity(card.custom_rarity)) {
    return '#dc2626'; // Rouge de Noël par défaut
  }
  return null;
};

export const cardDisplayColor = (card: GameCard): string =>
  specialRarityColor(card) ?? (card.custom_rarity ? 'hsl(var(--rarity-special))' : (RARITY_CONFIG[card.rarity]?.color ?? RARITY_CONFIG['common'].color));

export const rarityBadgeStyle = (card: GameCard): CSSProperties | undefined => {
  if (isChristmasRarity(card.custom_rarity)) {
    return {
      background: 'linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #f59e0b 100%)',
      color: '#ffffff',
      boxShadow: '0 0 12px rgba(220, 38, 38, 0.6), inset 0 0 6px rgba(245, 158, 11, 0.4)',
      border: '1px solid rgba(245, 158, 11, 0.7)',
    };
  }
  const color = specialRarityColor(card);
  if (!color) return undefined;
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  const foreground = (r * 299 + g * 587 + b * 114) / 1000 >= 155
    ? 'hsl(var(--primary-foreground))' : 'hsl(var(--foreground))';
  return { backgroundColor: color, color: foreground };
};