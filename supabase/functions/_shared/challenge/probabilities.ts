export type Weights = Record<string, number>;
export function interpolateWeights(table: Record<number, Weights>, multiplier: number, fallback: Weights): Weights {
  const keys = Object.keys(table).map(Number).sort((a, b) => a - b);
  if (!keys.length) return fallback;
  const low = [...keys].reverse().find(k => k <= multiplier) ?? keys[0];
  const high = keys.find(k => k >= multiplier) ?? keys[keys.length - 1];
  const factor = high === low ? 0 : (multiplier - low) / (high - low);
  return Object.fromEntries(Object.keys(fallback).map(rarity => [rarity, Math.max(0, table[low][rarity] + (table[high][rarity] - table[low][rarity]) * factor)]));
}