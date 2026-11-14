import type { ShopCatalogItem } from './catalog.ts';

export const MAX_MARKET_PRICE = 2147483647;

export function isValidMarketPrice(price: number): boolean {
  return Number.isInteger(price) && price >= 0 && price <= MAX_MARKET_PRICE;
}

export function marketItemPrice(item: Pick<ShopCatalogItem, 'id' | 'price'>, prices: Record<string, number>): number {
  const custom = prices[item.id];
  return isValidMarketPrice(custom) ? custom : item.price;
}