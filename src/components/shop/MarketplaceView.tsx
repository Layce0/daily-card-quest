import React, { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useMarketplace,
  MarketplaceItem,
  OpenAuction,
  AuctionBid,
} from '@/hooks/useMarketplace';
import { useAuth } from '@/contexts/AuthContext';
import { useAllCards, UserCardWithCount } from '@/hooks/useCards';
import { useSfx } from '@/hooks/useSfx';
import { GameCard, Rarity } from '@/types/card';
import { cn } from '@/lib/utils';
import { TradeHistoryDialog } from '@/components/shop/TradeHistoryDialog';
import { toast } from 'sonner';
import {
  Gavel, Plus, History, Check, X,
  Search, Trash2, ArrowLeft,
  ChevronRight, Clock, Eye, Sparkles
} from 'lucide-react';

/* ────────────────────────────────────────────────────────────
   Badge de rareté simple et lisible
   ──────────────────────────────────────────────────────────── */
const RarityBadge = ({ rarity }: { rarity?: string }) => {
  const { t } = useTranslation();
  const r = (rarity || 'common').toLowerCase();
  const label = t(`rarity.${r}`, r);
  const cfg = {
    legendary: { bg: 'bg-amber-500/20', text: 'text-amber-300', border: 'border-amber-400/40' },
    epic: { bg: 'bg-purple-500/20', text: 'text-purple-300', border: 'border-purple-400/40' },
    rare: { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-400/40' },
    common: { bg: 'bg-zinc-500/20', text: 'text-zinc-300', border: 'border-zinc-500/40' },
    event: { bg: 'bg-red-500/20', text: 'text-red-300', border: 'border-red-400/40' },
  }[r] || { bg: 'bg-zinc-500/20', text: 'text-zinc-300', border: 'border-zinc-500/40' };

  return (
    <span className={cn("inline-block px-1.5 py-0.2 rounded-full text-[8px] sm:text-[9px] font-bold border uppercase tracking-wider", cfg.bg, cfg.text, cfg.border)}>
      {label}
    </span>
  );
};

/* ────────────────────────────────────────────────────────────
   Formatage du temps restant
   ──────────────────────────────────────────────────────────── */
const getRemainingTimeText = (endsAt: string, t: any) => {
  const diff = new Date(endsAt).getTime() - Date.now();
  if (diff <= 0) return t('marketplace.ended');
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

/* ────────────────────────────────────────────────────────────
   Carte d'une enchère (Design Épuré & Mobile-First)
   ──────────────────────────────────────────────────────────── */
const AuctionCard = ({
  auction,
  isMine,
  hasBid,
  onBidClick,
  onManageClick,
  onCancelClick,
}: {
  auction: OpenAuction;
  isMine: boolean;
  hasBid: boolean;
  onBidClick: () => void;
  onManageClick: () => void;
  onCancelClick: () => void;
}) => {
  const { t } = useTranslation();
  const remaining = getRemainingTimeText(auction.endsAt, t);
  const isExpired = new Date(auction.endsAt).getTime() - Date.now() <= 0;

  return (
    <div className="flex flex-col p-2.5 sm:p-3 rounded-2xl bg-zinc-900/80 border border-white/10 shadow-md gap-2.5 hover:border-white/20 transition-all">
      {/* En-tête : Vendeur & Compte à rebours */}
      <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-zinc-400">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 text-black font-black text-[8px] sm:text-[9px] flex items-center justify-center flex-shrink-0">
            {auction.creatorName ? auction.creatorName.charAt(0).toUpperCase() : 'J'}
          </div>
          <span className="font-semibold text-zinc-200 truncate">
            {isMine ? t('marketplace.myAuction') : auction.creatorName || t('marketplace.player')}
          </span>
        </div>

        <div className={cn(
          "flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold border flex-shrink-0",
          isExpired
            ? "bg-red-500/10 text-red-400 border-red-500/30"
            : "bg-amber-400/10 text-amber-300 border-amber-400/25"
        )}>
          <Clock className="w-2.5 h-2.5" />
          <span>{remaining}</span>
        </div>
      </div>

      {/* Item aux enchères */}
      <div className="flex items-center gap-2.5 bg-black/40 p-2 rounded-xl border border-white/5">
        <div className="relative w-12 h-16 sm:w-14 sm:h-19 rounded-lg overflow-hidden bg-zinc-900 border border-white/10 flex-shrink-0 shadow-sm">
          {auction.item.imageUrl ? (
            <img src={auction.item.imageUrl} alt={auction.item.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-zinc-800">
              <Sparkles className="w-4 h-4 text-zinc-500" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <p className="text-xs sm:text-sm font-bold text-white truncate" title={auction.item.name}>
            {auction.item.name}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <RarityBadge rarity={auction.item.rarity} />
          </div>
          <p className="text-[10px] text-zinc-400 mt-1 flex items-center gap-1">
            <Gavel className="w-3 h-3 text-amber-400" />
            <span className="font-semibold text-zinc-200">{auction.bids.length}</span>
            <span>
              {auction.bids.length > 1
                ? t('marketplace.bidsReceived', { count: auction.bids.length })
                : t('marketplace.bidReceived', { count: auction.bids.length })}
            </span>
          </p>
        </div>
      </div>

      {/* Actions */}
      <div>
        {isMine ? (
          <div className="flex items-center gap-1.5">
            <button
              onClick={onManageClick}
              className="flex-1 py-1.5 sm:py-2 px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-300 text-[10px] sm:text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t('marketplace.manageBidsCount', { count: auction.bids.length })}</span>
            </button>
            <button
              onClick={onCancelClick}
              title={t('marketplace.cancelAuction')}
              className="p-1.5 sm:p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 hover:text-red-300 transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={onBidClick}
            disabled={isExpired}
            className={cn(
              "w-full py-2 px-3 rounded-xl font-black text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer",
              isExpired
                ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                : hasBid
                  ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:brightness-110 active:scale-98"
                  : "bg-gradient-to-r from-amber-400 to-yellow-500 text-black hover:brightness-105 active:scale-98"
            )}
          >
            <Gavel className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{hasBid ? t('marketplace.modifyBid') : t('marketplace.placeBidAction')}</span>
          </button>
        )}
      </div>
    </div>
  );
};

/* ────────────────────────────────────────────────────────────
   Flux 1 : Créer une enchère (Sans sous-modale)
   ──────────────────────────────────────────────────────────── */
const CreateAuctionFlow = ({
  userCards,
  onCancel,
  onSubmit,
}: {
  userCards: UserCardWithCount[];
  onCancel: () => void;
  onSubmit: (item: MarketplaceItem, durationMinutes: number) => void;
}) => {
  const { t } = useTranslation();
  const [selectedCard, setSelectedCard] = useState<UserCardWithCount | null>(null);
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [searchQuery, setSearchQuery] = useState('');

  const myCards = useMemo(() => {
    let list = userCards.filter(c => c.count > 0);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c => c.title.toLowerCase().includes(q));
    }
    return list;
  }, [userCards, searchQuery]);

  const handleLaunch = () => {
    if (!selectedCard) {
      toast.error(t('marketplace.selectCardToAuction'));
      return;
    }
    onSubmit(
      {
        type: 'card',
        id: selectedCard.id,
        name: selectedCard.title,
        imageUrl: selectedCard.image_url,
        rarity: selectedCard.rarity as Rarity,
      },
      durationMinutes
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#07070b] overflow-hidden text-white">
      {/* En-tête */}
      <div className="p-2 sm:p-3 bg-zinc-950/95 border-b border-white/10 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onCancel}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-300 flex-shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('marketplace.back')}</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 truncate">
              <Gavel className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              {t('marketplace.launchAuctionTitle')}
            </h2>
            <p className="text-[10px] text-zinc-400 truncate">
              {t('marketplace.chooseCardToAuction')}
            </p>
          </div>
        </div>

        <button
          onClick={onCancel}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white flex-shrink-0 hover:bg-white/5 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Durée de l'enchère */}
      <div className="px-2.5 py-2 bg-black/40 border-b border-white/5 flex items-center justify-between gap-2 flex-shrink-0">
        <span className="text-[10px] sm:text-xs font-bold text-zinc-300 flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          {t('marketplace.durationLabel')}
        </span>
        <div className="flex gap-1">
          {[
            { label: t('marketplace.duration1Hour'), minutes: 60 },
            { label: t('marketplace.duration6Hours'), minutes: 360 },
            { label: t('marketplace.duration24Hours'), minutes: 1440 },
          ].map(d => (
            <button
              key={d.minutes}
              onClick={() => setDurationMinutes(d.minutes)}
              className={cn(
                "px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold border transition-all cursor-pointer",
                durationMinutes === d.minutes
                  ? "bg-amber-400/20 text-amber-300 border-amber-400/40"
                  : "bg-white/5 text-zinc-400 border-transparent hover:text-white"
              )}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Champ de recherche */}
      <div className="px-2.5 sm:px-3 pt-2 pb-1 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-400" />
          <input
            type="text"
            placeholder={t('marketplace.filterMyCards')}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/60"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-2 text-zinc-500 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Grille des cartes disponibles */}
      <div className="flex-1 overflow-y-auto px-2.5 sm:px-3 py-1.5 min-h-0">
        {myCards.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-zinc-500">
            <p className="text-xs font-bold text-zinc-400">{t('marketplace.noCardsAvailable')}</p>
            <p className="text-[10px] text-zinc-600 mt-0.5">{t('marketplace.openPacksInShop')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2 pb-2">
            {myCards.map(card => {
              const isSelected = selectedCard?.id === card.id;
              return (
                <button
                  key={card.id}
                  onClick={() => setSelectedCard(card)}
                  className={cn(
                    "group relative flex flex-col items-center p-1 sm:p-1.5 rounded-xl border transition-all text-center cursor-pointer",
                    isSelected
                      ? "bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50 shadow-md"
                      : "bg-black/40 border-white/10 hover:border-white/30"
                  )}
                >
                  <div className="w-full aspect-[3/4] rounded-lg overflow-hidden bg-zinc-900 border border-white/5 mb-1 flex-shrink-0">
                    <img src={card.image_url} alt={card.title} className="w-full h-full object-cover" />
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-bold text-white truncate w-full px-0.5">
                    {card.title}
                  </span>
                  <span className="text-[8px] sm:text-[9px] text-amber-400 font-bold">
                    ×{card.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Barre d'action inférieure */}
      <div className="p-2 sm:p-2.5 bg-zinc-950/95 border-t border-white/10 flex items-center justify-between gap-2 flex-shrink-0">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] text-zinc-400 truncate">
            {selectedCard
              ? t('marketplace.selectedCardLabel', { name: selectedCard.title })
              : t('marketplace.chooseCardAbove')}
          </p>
        </div>
        <button
          onClick={handleLaunch}
          disabled={!selectedCard}
          className={cn(
            "py-2 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md",
            selectedCard
              ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-black hover:brightness-105 active:scale-98 cursor-pointer"
              : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
          )}
        >
          <Gavel className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{t('marketplace.confirmLaunchAuction')}</span>
        </button>
      </div>
    </div>
  );
};

/* ────────────────────────────────────────────────────────────
   Flux 2 : Faire une offre sur une enchère
   ──────────────────────────────────────────────────────────── */
const BiddingFlow = ({
  auction,
  userCards,
  onCancel,
  onSubmit,
}: {
  auction: OpenAuction;
  userCards: UserCardWithCount[];
  onCancel: () => void;
  onSubmit: (auctionId: string, item: MarketplaceItem) => void;
}) => {
  const { t } = useTranslation();
  const [selectedCard, setSelectedCard] = useState<UserCardWithCount | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const myCards = useMemo(() => {
    let list = userCards.filter(c => c.count > 0);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c => c.title.toLowerCase().includes(q));
    }
    return list;
  }, [userCards, searchQuery]);

  const handleSendBid = () => {
    if (!selectedCard) {
      toast.error(t('marketplace.chooseCardToOffer'));
      return;
    }
    onSubmit(auction.id, {
      type: 'card',
      id: selectedCard.id,
      name: selectedCard.title,
      imageUrl: selectedCard.image_url,
      rarity: selectedCard.rarity as Rarity,
    });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#07070b] overflow-hidden text-white">
      {/* En-tête */}
      <div className="p-2 sm:p-3 bg-zinc-950/95 border-b border-white/10 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onCancel}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-300 flex-shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('marketplace.back')}</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 truncate">
              <Gavel className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              {t('marketplace.placeBidAction')}
            </h2>
            <p className="text-[10px] text-zinc-400 truncate">
              {t('marketplace.bidForAuctionOf', { name: auction.creatorName })}
            </p>
          </div>
        </div>

        <button
          onClick={onCancel}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white flex-shrink-0 hover:bg-white/5 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Carte visée en enchère */}
      <div className="px-2.5 py-2 bg-black/40 border-b border-white/5 flex items-center gap-2.5 flex-shrink-0">
        <div className="w-8 h-11 rounded-lg overflow-hidden bg-zinc-900 border border-white/10 flex-shrink-0">
          <img src={auction.item.imageUrl} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-amber-400 block">{t('marketplace.targetAuction')}</span>
          <p className="text-xs font-bold text-white truncate">{auction.item.name}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <RarityBadge rarity={auction.item.rarity} />
            <span className="text-[9px] text-zinc-400">⏱️ {getRemainingTimeText(auction.endsAt, t)}</span>
          </div>
        </div>
      </div>

      {/* Titre et recherche */}
      <div className="px-2.5 sm:px-3 pt-2 pb-1 flex-shrink-0">
        <p className="text-[11px] font-bold text-zinc-300 mb-1.5">
          {t('marketplace.chooseCardYouOffer')}
        </p>
        <div className="relative">
          <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-400" />
          <input
            type="text"
            placeholder={t('marketplace.filterAmongMyCards')}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/60"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-2 text-zinc-500 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Grille de mes cartes */}
      <div className="flex-1 overflow-y-auto px-2.5 sm:px-3 py-1.5 min-h-0">
        {myCards.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-zinc-500">
            <p className="text-xs font-bold text-zinc-400">{t('marketplace.noCardsAvailable')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2 pb-2">
            {myCards.map(card => {
              const isSelected = selectedCard?.id === card.id;
              return (
                <button
                  key={card.id}
                  onClick={() => setSelectedCard(card)}
                  className={cn(
                    "group relative flex flex-col items-center p-1 sm:p-1.5 rounded-xl border transition-all text-center cursor-pointer",
                    isSelected
                      ? "bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50 shadow-md"
                      : "bg-black/40 border-white/10 hover:border-white/30"
                  )}
                >
                  <div className="w-full aspect-[3/4] rounded-lg overflow-hidden bg-zinc-900 border border-white/5 mb-1 flex-shrink-0">
                    <img src={card.image_url} alt={card.title} className="w-full h-full object-cover" />
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-bold text-white truncate w-full px-0.5">
                    {card.title}
                  </span>
                  <span className="text-[8px] sm:text-[9px] text-amber-400 font-bold">
                    ×{card.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Barre d'action inférieure */}
      <div className="p-2 sm:p-2.5 bg-zinc-950/95 border-t border-white/10 flex items-center justify-between gap-2 flex-shrink-0">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] text-zinc-400 truncate">
            {selectedCard
              ? t('marketplace.offeredCardLabel', { name: selectedCard.title })
              : t('marketplace.selectACard')}
          </p>
        </div>
        <button
          onClick={handleSendBid}
          disabled={!selectedCard}
          className={cn(
            "py-2 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md",
            selectedCard
              ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-black hover:brightness-105 active:scale-98 cursor-pointer"
              : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
          )}
        >
          <Gavel className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{t('marketplace.sendMyBid')}</span>
        </button>
      </div>
    </div>
  );
};

/* ────────────────────────────────────────────────────────────
   Flux 3 : Gérer les offres reçues sur mon enchère
   ──────────────────────────────────────────────────────────── */
const ViewBidsFlow = ({
  auction,
  onClose,
  onAcceptBid,
  onCancelAuction,
}: {
  auction: OpenAuction;
  onClose: () => void;
  onAcceptBid: (auctionId: string, bidId: string) => void;
  onCancelAuction: (auctionId: string) => void;
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex-1 flex flex-col h-full bg-[#07070b] overflow-hidden text-white">
      {/* En-tête */}
      <div className="p-2 sm:p-3 bg-zinc-950/95 border-b border-white/10 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onClose}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-300 flex-shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('marketplace.back')}</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 truncate">
              <Eye className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              {t('marketplace.receivedBidsCount', { count: auction.bids.length })}
            </h2>
            <p className="text-[10px] text-zinc-400 truncate">
              {t('marketplace.forYourCard', { name: auction.item.name })}
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white flex-shrink-0 hover:bg-white/5 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Rappel de la carte mise en enchère */}
      <div className="px-2.5 py-2 bg-black/40 border-b border-white/5 flex items-center justify-between gap-2 flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-10 rounded overflow-hidden bg-zinc-900 border border-white/10 flex-shrink-0">
            <img src={auction.item.imageUrl} alt="" className="w-full h-full object-cover" />
          </div>
          <div className="min-w-0">
            <span className="text-[8px] font-bold uppercase tracking-wider text-amber-400 block">{t('marketplace.yourCardInPlay')}</span>
            <p className="text-xs font-bold text-white truncate">{auction.item.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-zinc-400 bg-white/5 px-2 py-1 rounded-lg">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>{getRemainingTimeText(auction.endsAt, t)}</span>
        </div>
      </div>

      {/* Liste des offres reçues */}
      <div className="flex-1 overflow-y-auto p-2.5 sm:p-3 min-h-0 space-y-2">
        {auction.bids.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-zinc-500">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center mb-2">
              <Gavel className="w-6 h-6 text-zinc-600" />
            </div>
            <p className="text-xs font-bold text-zinc-300">{t('marketplace.noBidsReceivedYet')}</p>
            <p className="text-[10px] text-zinc-500 max-w-xs mt-1">
              {t('marketplace.noBidsReceivedDesc')}
            </p>
          </div>
        ) : (
          auction.bids.map(bid => {
            const offeredItem = bid.offeredItems[0];
            return (
              <div
                key={bid.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-900/90 border border-white/10 gap-2.5 shadow-sm"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-11 rounded-lg overflow-hidden bg-zinc-800 border border-white/10 flex-shrink-0">
                    {offeredItem?.imageUrl ? (
                      <img src={offeredItem.imageUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Sparkles className="w-3.5 h-3.5 text-zinc-500" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {offeredItem ? offeredItem.name : t('marketplace.offeredItem')}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {offeredItem?.rarity && <RarityBadge rarity={offeredItem.rarity} />}
                      <span className="text-[9px] text-zinc-400">
                        {t('marketplace.by')} {bid.bidderName}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onAcceptBid(auction.id, bid.id)}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 text-white font-black text-[10px] sm:text-xs shadow-md transition-all flex items-center gap-1 flex-shrink-0 cursor-pointer active:scale-95"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>{t('marketplace.accept')}</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Pied de page : Annuler l'enchère */}
      <div className="p-2 sm:p-2.5 bg-zinc-950/95 border-t border-white/10 flex items-center justify-between flex-shrink-0">
        <button
          onClick={() => onCancelAuction(auction.id)}
          className="w-full py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{t('marketplace.cancelAndRetrieveCard')}</span>
        </button>
      </div>
    </div>
  );
};

/* ────────────────────────────────────────────────────────────
   Composant Principal : Marché des Enchères (100% Enchères)
   ──────────────────────────────────────────────────────────── */
export const MarketplaceTab = ({ userCards }: { userCards: UserCardWithCount[] }) => {
  const { t } = useTranslation();
  const { play } = useSfx();
  const {
    myId,
    openAuctions,
    myActiveAuctions,
    createAuction,
    placeBid,
    acceptBid,
    cancelAuction,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<'all' | 'mine'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);

  // Sous-vues
  const [isCreating, setIsCreating] = useState(false);
  const [biddingAuction, setBiddingAuction] = useState<OpenAuction | null>(null);
  const [managingAuction, setManagingAuction] = useState<OpenAuction | null>(null);

  // Filtrage
  const displayedAuctions = useMemo(() => {
    let list = activeTab === 'mine' ? myActiveAuctions : openAuctions;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(a =>
        a.item.name.toLowerCase().includes(q) ||
        a.creatorName?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeTab, myActiveAuctions, openAuctions, searchQuery]);

  // Si on est dans le flux de création d'enchère
  if (isCreating) {
    return (
      <CreateAuctionFlow
        userCards={userCards}
        onCancel={() => setIsCreating(false)}
        onSubmit={(item, duration) => {
          createAuction(item, duration);
          setIsCreating(false);
          toast.success(t('marketplace.auctionLaunchedSuccess'));
        }}
      />
    );
  }

  // Si on fait une offre sur une enchère
  if (biddingAuction) {
    return (
      <BiddingFlow
        auction={biddingAuction}
        userCards={userCards}
        onCancel={() => setBiddingAuction(null)}
        onSubmit={(auctionId, item) => {
          placeBid(auctionId, [item]);
          setBiddingAuction(null);
          toast.success(t('marketplace.bidSentSuccess'));
        }}
      />
    );
  }

  // Si on gère les offres reçues sur sa propre enchère
  if (managingAuction) {
    return (
      <ViewBidsFlow
        auction={managingAuction}
        onClose={() => setManagingAuction(null)}
        onAcceptBid={(auctionId, bidId) => {
          acceptBid(auctionId, bidId);
          setManagingAuction(null);
        }}
        onCancelAuction={(auctionId) => {
          cancelAuction(auctionId);
          setManagingAuction(null);
        }}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#07070b] overflow-hidden text-white">
      {/* ── Header Enchères ── */}
      <div className="p-2 sm:p-2.5 bg-zinc-950/90 border-b border-white/10 flex flex-col gap-2 flex-shrink-0">
        <div className="flex items-center justify-between gap-1.5">
          {/* Onglets compacts */}
          <div className="flex bg-black/60 p-0.5 rounded-xl border border-white/10 flex-shrink-0">
            <button
              onClick={() => { setActiveTab('all'); play('navClick'); }}
              className={cn(
                "px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition-all cursor-pointer flex items-center gap-1",
                activeTab === 'all'
                  ? "bg-white/15 text-white shadow-sm"
                  : "text-zinc-400 hover:text-white"
              )}
            >
              <Gavel className="w-3 h-3 text-amber-400" />
              <span>{t('marketplace.auctionsTab', { count: openAuctions.length })}</span>
            </button>

            <button
              onClick={() => { setActiveTab('mine'); play('navClick'); }}
              className={cn(
                "px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition-all cursor-pointer flex items-center gap-1",
                activeTab === 'mine'
                  ? "bg-white/15 text-white shadow-sm"
                  : "text-zinc-400 hover:text-white"
              )}
            >
              <span>{t('marketplace.mySalesTab', { count: myActiveAuctions.length })}</span>
              {myActiveAuctions.some(a => a.bids.length > 0) && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={() => setHistoryOpen(true)}
              title={t('marketplace.auctionHistory')}
              className="p-1.5 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-all cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsCreating(true)}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-black text-[10px] sm:text-xs flex items-center gap-1 shadow-[0_2px_10px_rgba(245,158,11,0.25)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>{t('marketplace.launchAuctionTitle')}</span>
            </button>
          </div>
        </div>

        {/* Barre de Recherche */}
        <div className="relative">
          <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-400" />
          <input
            type="text"
            placeholder={t('marketplace.searchAuctionsPlaceholder')}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/60"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-2 text-zinc-500 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Grille des Enchères ── */}
      <div className="flex-1 overflow-y-auto p-2 sm:p-3 min-h-0">
        {displayedAuctions.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-zinc-500">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center mb-2">
              <Gavel className="w-6 h-6 text-zinc-600" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-zinc-300">
              {activeTab === 'mine' ? t('marketplace.noMyAuctions') : t('marketplace.noAuctions')}
            </p>
            <p className="text-[10px] sm:text-[11px] text-zinc-500 max-w-xs mt-1">
              {activeTab === 'mine'
                ? t('marketplace.noMyAuctionsDesc')
                : t('marketplace.noAuctionsDesc')}
            </p>
            <button
              onClick={() => setIsCreating(true)}
              className="mt-3 px-3.5 py-1.5 rounded-xl bg-amber-400 text-black font-black text-xs shadow-md cursor-pointer hover:brightness-105 active:scale-95"
            >
              + {t('marketplace.launchAuctionTitle')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-2.5 max-w-4xl mx-auto pb-4">
            {displayedAuctions.map(auction => (
              <AuctionCard
                key={auction.id}
                auction={auction}
                isMine={auction.creatorId === myId}
                hasBid={auction.bids.some(b => b.bidderId === myId)}
                onBidClick={() => setBiddingAuction(auction)}
                onManageClick={() => setManagingAuction(auction)}
                onCancelClick={() => cancelAuction(auction.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Historique */}
      <TradeHistoryDialog
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        defaultTab="auction"
      />
    </div>
  );
};
