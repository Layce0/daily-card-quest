import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export interface TradeHistoryItem {
  type: 'card' | 'potion' | 'booster' | 'pack';
  id: string;
  name: string;
  imageUrl?: string;
  rarity?: string;
  quantity?: number;
  meta?: any;
}

export interface TradeHistoryEntry {
  id: string;
  type: 'p2p' | 'marketplace_direct' | 'marketplace_auction';
  timestamp: string; // ISO date
  partnerName: string;
  partnerId?: string;
  details: string;
  role?: 'seller' | 'buyer' | 'creator' | 'acceptor' | 'trader';
  givenItems: TradeHistoryItem[];
  receivedItems: TradeHistoryItem[];
}

const getHistoryStorageKey = (userId?: string) => `flipz_trade_history_${userId || 'guest'}`;

export const loadTradeHistory = (userId?: string): TradeHistoryEntry[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getHistoryStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('Failed to parse trade history:', e);
    return [];
  }
};

export const saveTradeHistory = (userId: string | undefined, history: TradeHistoryEntry[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getHistoryStorageKey(userId), JSON.stringify(history.slice(0, 100)));
    window.dispatchEvent(new CustomEvent('flipz_trade_history_updated'));
  } catch (e) {
    console.warn('Failed to save trade history:', e);
  }
};

export const recordTradeHistoryEntry = (
  userId: string | undefined,
  entry: Omit<TradeHistoryEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
) => {
  const current = loadTradeHistory(userId);
  const newEntry: TradeHistoryEntry = {
    id: entry.id || `th_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: entry.timestamp || new Date().toISOString(),
    type: entry.type,
    partnerName: entry.partnerName,
    partnerId: entry.partnerId,
    details: entry.details,
    role: entry.role,
    givenItems: entry.givenItems,
    receivedItems: entry.receivedItems,
  };

  if (current.some(e => e.id === newEntry.id)) {
    return;
  }

  const updated = [newEntry, ...current];
  saveTradeHistory(userId, updated);
};

export const useTradeHistory = () => {
  const { user } = useAuth();
  const userId = user?.id;
  const [history, setHistory] = useState<TradeHistoryEntry[]>(() => loadTradeHistory(userId));

  useEffect(() => {
    setHistory(loadTradeHistory(userId));
  }, [userId]);

  useEffect(() => {
    const handleUpdate = () => {
      setHistory(loadTradeHistory(userId));
    };
    window.addEventListener('flipz_trade_history_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('flipz_trade_history_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [userId]);

  const addEntry = useCallback((entry: Omit<TradeHistoryEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: string }) => {
    recordTradeHistoryEntry(userId, entry);
  }, [userId]);

  const clearHistory = useCallback(() => {
    saveTradeHistory(userId, []);
    setHistory([]);
  }, [userId]);

  return {
    history,
    addEntry,
    clearHistory,
  };
};
