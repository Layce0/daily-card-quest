import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useTradeHistory, TradeHistoryEntry, TradeHistoryItem } from '@/hooks/useTradeHistory';
import { RARITY_CONFIG } from '@/types/card';
import { cn } from '@/lib/utils';
import {
  History,
  Clock,
  ArrowLeftRight,
  Gavel,
  Users,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownLeft,
  Trash2,
  Package,
  Zap,
  Sparkles,
  Inbox,
  X,
} from 'lucide-react';
import { PotionBottle } from '@/components/inventory/PotionIcons';
import { getPackImage } from '@/components/shop/PackPurchasedDialog';

interface TradeHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: 'all' | 'auctions' | 'direct' | 'p2p';
}

function formatDate(iso: string) {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    return d.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Récemment';
  }
}

function getRarityBadge(rarity?: string) {
  const r = (rarity || 'common').toLowerCase();
  if (r === 'legendary') return 'bg-amber-400 text-black font-extrabold';
  if (r === 'epic') return 'bg-purple-600 text-white font-bold';
  if (r === 'rare') return 'bg-blue-600 text-white font-bold';
  return 'bg-zinc-700 text-zinc-300';
}

export const HistoryItemCard: React.FC<{ item: TradeHistoryItem; variant: 'given' | 'received' }> = ({
  item,
  variant,
}) => {
  const { t } = useTranslation();
  const isGiven = variant === 'given';
  const isCard = item.type === 'card';
  const isPotion = item.type === 'potion';
  const isPack = item.type === 'pack' || item.type === 'booster';

  return (
    <div
      className={cn(
        "flex items-center gap-2 p-1.5 rounded-lg border text-left transition-all",
        isGiven
          ? "bg-rose-500/5 border-rose-500/20 hover:border-rose-500/40"
          : "bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40"
      )}
    >
      {/* Thumbnail */}
      <div className="w-10 h-10 rounded-md overflow-hidden bg-black/60 border border-white/10 flex-shrink-0 relative flex items-center justify-center">
        {isCard && item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
        ) : isPotion ? (
          <div className="scale-75">
            <PotionBottle type={item.meta?.potionType || item.meta?.type || 'luck'} size={40} />
          </div>
        ) : isPack ? (
          <img
            src={getPackImage(item.meta?.packId || item.id || 'booster')}
            alt={item.name}
            className="w-full h-full object-contain p-0.5"
          />
        ) : (
          <Sparkles className="w-4 h-4 text-zinc-400" />
        )}
        {item.quantity && item.quantity > 1 && (
          <span className="absolute bottom-0.5 right-0.5 bg-yellow-400 text-black text-[8px] font-black px-1 rounded-full">
            x{item.quantity}
          </span>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-bold text-white truncate leading-tight">{item.name}</p>
        <div className="flex items-center gap-1 mt-0.5">
          {item.rarity && (
            <span
              className={cn(
                "text-[8px] px-1 py-0.2 rounded font-extrabold uppercase",
                getRarityBadge(item.rarity)
              )}
            >
              {RARITY_CONFIG[item.rarity]?.label || item.rarity}
            </span>
          )}
          <span className="text-[9px] text-zinc-500">
            {isCard ? t('tradeHistory.itemCard', 'Carte') : isPotion ? t('tradeHistory.itemPotion', 'Potion') : t('tradeHistory.itemBooster', 'Booster')}
          </span>
        </div>
      </div>
    </div>
  );
};

export const TradeHistoryContent: React.FC<{
  defaultTab?: 'all' | 'auctions' | 'direct' | 'p2p';
  onClose?: () => void;
}> = ({ defaultTab = 'all', onClose }) => {
  const { t } = useTranslation();
  const { history, clearHistory } = useTradeHistory();
  const [activeTab, setActiveTab] = useState<'all' | 'auctions' | 'direct' | 'p2p'>(defaultTab);

  const filteredHistory = useMemo(() => {
    if (activeTab === 'auctions') {
      return history.filter(h => h.type === 'marketplace_auction');
    }
    if (activeTab === 'direct') {
      return history.filter(h => h.type === 'marketplace_direct');
    }
    if (activeTab === 'p2p') {
      return history.filter(h => h.type === 'p2p');
    }
    return history;
  }, [history, activeTab]);

  const counts = useMemo(() => {
    return {
      all: history.length,
      auctions: history.filter(h => h.type === 'marketplace_auction').length,
      direct: history.filter(h => h.type === 'marketplace_direct').length,
      p2p: history.filter(h => h.type === 'p2p').length,
    };
  }, [history]);

  return (
    <div className="flex flex-col h-full bg-[#0d0e1b] text-white">
      {/* Header bar */}
      <div className="p-3.5 sm:p-4 border-b border-zinc-800/80 bg-[#121324] space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center">
              <History className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                {t('tradeHistory.title', 'Historique des Transactions')}
              </h3>
              <p className="text-[11px] text-zinc-400">
                {t('tradeHistory.subtitle', 'Consultez vos échanges et enchères passés')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(t('tradeHistory.confirmClear', "Voulez-vous effacer l'historique des transactions ?"))) {
                    clearHistory();
                  }
                }}
                title={t('tradeHistory.clearHistory', "Effacer l'historique")}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Subtab Switcher */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pt-1">
          <button
            onClick={() => setActiveTab('all')}
            className={cn(
              "px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'all'
                ? "bg-amber-400 text-black shadow-sm"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
            )}
          >
            {t('tradeHistory.tabAll', 'Tous')}
            <span className={cn(
              "px-1.5 py-0.2 rounded-full text-[9px] font-black",
              activeTab === 'all' ? "bg-black/20 text-black" : "bg-white/10 text-zinc-300"
            )}>
              {counts.all}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('auctions')}
            className={cn(
              "px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'auctions'
                ? "bg-amber-400 text-black shadow-sm"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
            )}
          >
            <Gavel className="w-3 h-3" />
            {t('tradeHistory.tabAuctions', 'Enchères')}
            {counts.auctions > 0 && (
              <span className={cn(
                "px-1.5 py-0.2 rounded-full text-[9px] font-black",
                activeTab === 'auctions' ? "bg-black/20 text-black" : "bg-white/10 text-zinc-300"
              )}>
                {counts.auctions}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('direct')}
            className={cn(
              "px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'direct'
                ? "bg-amber-400 text-black shadow-sm"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
            )}
          >
            <ArrowLeftRight className="w-3 h-3" />
            {t('tradeHistory.tabMarket', 'Marché')}
            {counts.direct > 0 && (
              <span className={cn(
                "px-1.5 py-0.2 rounded-full text-[9px] font-black",
                activeTab === 'direct' ? "bg-black/20 text-black" : "bg-white/10 text-zinc-300"
              )}>
                {counts.direct}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('p2p')}
            className={cn(
              "px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'p2p'
                ? "bg-purple-600 text-white shadow-sm"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
            )}
          >
            <Users className="w-3 h-3" />
            {t('tradeHistory.tabP2P', 'Échanges P2P')}
            {counts.p2p > 0 && (
              <span className={cn(
                "px-1.5 py-0.2 rounded-full text-[9px] font-black",
                activeTab === 'p2p' ? "bg-white/20 text-white" : "bg-white/10 text-zinc-300"
              )}>
                {counts.p2p}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Content List */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 max-h-[60vh] scrollbar-thin">
        {filteredHistory.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-zinc-800/60 border border-zinc-700/60 flex items-center justify-center mx-auto text-zinc-500">
              <Inbox className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-white">{t('tradeHistory.emptyTitle', "Aucun échange dans l'historique")}</p>
              <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                {t('tradeHistory.emptyDesc', 'Vos transactions complétées (enchères validées, échanges du marché ou échanges entre amis) apparaîtront ici automatiquement.')}
              </p>
            </div>
          </div>
        ) : (
          filteredHistory.map(entry => {
            const isAuction = entry.type === 'marketplace_auction';
            const isDirect = entry.type === 'marketplace_direct';
            const isP2P = entry.type === 'p2p';

            return (
              <div
                key={entry.id}
                className="rounded-xl border border-zinc-800 bg-[#121323] p-3.5 space-y-2.5 shadow-md hover:border-zinc-700 transition-all"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[9px] font-extrabold flex items-center gap-1",
                        isAuction && "bg-amber-400/20 text-amber-300 border border-amber-400/30",
                        isDirect && "bg-cyan-400/20 text-cyan-300 border border-cyan-400/30",
                        isP2P && "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                      )}
                    >
                      {isAuction && <Gavel className="w-2.5 h-2.5" />}
                      {isDirect && <ArrowLeftRight className="w-2.5 h-2.5" />}
                      {isP2P && <Users className="w-2.5 h-2.5" />}
                      {isAuction ? t('tradeHistory.badgeAuction', 'Enchère') : isDirect ? t('tradeHistory.badgeDirect', 'Échange Marché') : t('tradeHistory.badgeP2P', 'Échange P2P')}
                    </span>
                    <span className="text-[11px] font-bold text-zinc-300">
                      {entry.partnerName ? t('tradeHistory.withPartner', { partner: entry.partnerName, defaultValue: `Avec ${entry.partnerName}` }) : t('tradeHistory.tradeCompleted', 'Échange validé')}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                    <Clock className="w-3 h-3" />
                    <span>{formatDate(entry.timestamp)}</span>
                  </div>
                </div>

                {entry.details && (
                  <p className="text-[10px] text-zinc-400 italic">
                    {entry.details}
                  </p>
                )}

                {/* Dual columns: Given vs Received */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-zinc-800/80">
                  {/* Given items */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[10px] font-bold text-rose-400 uppercase tracking-wider">
                      <ArrowUpRight className="w-3 h-3" />
                      <span>{t('tradeHistory.youGave', { count: entry.givenItems.length, defaultValue: `Vous avez donné (${entry.givenItems.length})` })}</span>
                    </div>
                    <div className="space-y-1">
                      {entry.givenItems.map((item, idx) => (
                        <HistoryItemCard key={idx} item={item} variant="given" />
                      ))}
                    </div>
                  </div>

                  {/* Received items */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                      <ArrowDownLeft className="w-3 h-3" />
                      <span>{t('tradeHistory.youReceived', { count: entry.receivedItems.length, defaultValue: `Vous avez reçu (${entry.receivedItems.length})` })}</span>
                    </div>
                    <div className="space-y-1">
                      {entry.receivedItems.map((item, idx) => (
                        <HistoryItemCard key={idx} item={item} variant="received" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const TradeHistoryDialog: React.FC<TradeHistoryDialogProps> = ({
  open,
  onOpenChange,
  defaultTab = 'all',
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg w-[95vw] max-h-[85vh] p-0 bg-[#0d0e1b] border border-zinc-800 text-white rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <DialogTitle className="sr-only">Historique des transactions</DialogTitle>
        <DialogDescription className="sr-only">Liste de tous vos échanges et enchères passés</DialogDescription>
        <TradeHistoryContent defaultTab={defaultTab} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
};
