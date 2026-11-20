import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { getCycleMarketItems, MARKET_CYCLE_DURATION_MS, type ShopCatalogItem } from '@/lib/minigameShopCatalog';
import type { GameCard } from '@/types/card';
import type { StoredPack } from '@/types/inventory';
import { marketItemPrice } from '../../supabase/functions/_shared/challenge/prices';

export { MARKET_CYCLE_DURATION_MS };
export interface ChallengeRun { id: string; streak: number; status: string; currentCard: GameCard; odds: { higher: number; lowerOrEqual: number } }
export interface ChallengeInventoryEntry { id: string; kind: 'pack' | 'potion'; payload: any; consumed_at: string | null; expires_at: string | null; created_at: string }
export interface ChallengeState { coins: number; cycleId: number; serverTime: number; halloween: boolean; marketPrices?: Record<string,number>; jokerCardIds?: Record<string, string[]>; purchasedSlots: string[]; inventory: ChallengeInventoryEntry[]; deliveredIds?: string[]; run: ChallengeRun | null; revealedCard?: GameCard; win?: boolean; stale?: boolean; cards?: GameCard[]; opened?: StoredPack; lastDailyCardAt: string | null }
export class ChallengeRequestError extends Error {
  readonly retryable: boolean;

  constructor(message: string, retryable: boolean) {
    super(message);
    this.retryable = retryable;
  }
}

export async function challengeRequest(body: Record<string, unknown>): Promise<ChallengeState> {
  const { data, error } = await supabase.functions.invoke('challenge', { body });
  if (error) {
    let message = 'Action impossible. Réessayez.';
    const response = error.context;
    const retryable = !(response instanceof Response) || response.status >= 500;
    try { if (response instanceof Response) message = (await response.json()).error || message; } catch { /* safe fallback */ }
    throw new ChallengeRequestError(message, retryable);
  }
  if (data?.error) throw new ChallengeRequestError(data.error, false);
  return data;
}
export const useMinigame = () => {
  const { user } = useAuth(); const qc = useQueryClient();
  const pendingRequests = useRef(new Map<string, string>());
  const key = ['challenge-state', user?.id];
  const state = useQuery({ queryKey: key, enabled: !!user, queryFn: () => challengeRequest({ action: 'state' }), staleTime: 10000, refetchInterval: 30000 });
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const offset = state.data ? state.data.serverTime - state.dataUpdatedAt : 0;
  const cycleId = Math.floor((now + offset) / MARKET_CYCLE_DURATION_MS);
  useEffect(() => { if (state.data && state.data.cycleId !== cycleId) void state.refetch(); }, [cycleId, state.data?.cycleId]);
  const secondsRemaining = Math.max(0, Math.ceil(((cycleId + 1) * MARKET_CYCLE_DURATION_MS - now - offset) / 1000));
  const { data: itemImages = {} } = useQuery({ queryKey: ['market-item-images'], queryFn: async () => { const { data, error } = await supabase.from('market_item_images').select('item_id,image_url'); if (error) throw error; return Object.fromEntries((data || []).map(r => [r.item_id, r.image_url])); }, staleTime: 60000 });
  const marketItems = useMemo(() => getCycleMarketItems(cycleId, state.data?.halloween || false).map(item => ({ ...item, price: marketItemPrice(item,state.data?.marketPrices ?? {}), imageUrl: itemImages[item.id] ?? item.imageUrl })), [cycleId, state.data?.halloween, state.data?.marketPrices, itemImages]);
  const action = useCallback(async (body: Record<string, unknown>) => {
    const operationKey = JSON.stringify([user?.id, body]);
    const requestId = pendingRequests.current.get(operationKey) ?? crypto.randomUUID();
    const request = { requestId, ...body };
    pendingRequests.current.set(operationKey, requestId);
    let result: ChallengeState;
    try {
      try { result = await challengeRequest(request); }
      catch (error) {
        if (!(error instanceof ChallengeRequestError) || !error.retryable) throw error;
        result = await challengeRequest(request);
      }
    } catch (error) {
      if (!(error instanceof ChallengeRequestError) || !error.retryable) pendingRequests.current.delete(operationKey);
      if (error instanceof Error && error.message.startsWith('Le prix a changé')) void qc.invalidateQueries({ queryKey: ['challenge-state', user?.id] });
      throw error;
    }
    pendingRequests.current.delete(operationKey);
    qc.setQueryData(['challenge-state', user?.id], result);
    if (user) {
      if (result.lastDailyCardAt) localStorage.setItem(`flipz_last_daily_card_${user.id}`, result.lastDailyCardAt);
      else localStorage.removeItem(`flipz_last_daily_card_${user.id}`);
    }
    for (const queryKey of [['user-cards'], ['user-card-stats'], ['last-daily-card-at'], ['user-streak'], ['active-boosts']]) void qc.invalidateQueries({ queryKey });
    window.dispatchEvent(new CustomEvent('flipz:inventory-updated'));
    return result;
  }, [qc, user]);
  const buyMarketItem = (item: ShopCatalogItem, selectedCardIds: string[] = [], purchaseCycleId = cycleId) => action({ action: 'buy', itemId: item.id, cycleId: purchaseCycleId, selectedCardIds, expectedPrice:item.price });
  return { coins: state.data?.coins || 0, cycleId, data: state.data, isLoading: state.isLoading, error: state.error, refresh: state.refetch, action, marketItems, purchasedSlots: state.data?.cycleId === cycleId ? state.data.purchasedSlots : [], buyMarketItem, secondsRemaining, countdown: `${Math.floor(secondsRemaining / 60).toString().padStart(2, '0')}:${(secondsRemaining % 60).toString().padStart(2, '0')}` };
};
