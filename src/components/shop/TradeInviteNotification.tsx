import React from 'react';
import { useTranslation } from 'react-i18next';
import { useTradeInvite } from '@/hooks/useTradeInvite';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Handshake, X, Check } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

export const TradeInviteNotification: React.FC = () => {
  const { t } = useTranslation();
  const { incomingInvite, acceptInvite, declineInvite } = useTradeInvite();
  const navigate = useNavigate();
  const location = useLocation();

  if (!incomingInvite) return null;

  const handleAccept = () => {
    // Immediately persist pending room code to avoid missing events across navigation
    if (typeof window !== 'undefined') {
      (window as any).__pendingTradeRoomCode = incomingInvite.roomCode;
      try {
        sessionStorage.setItem('flipz_pending_trade_room', incomingInvite.roomCode);
        localStorage.setItem('flipz_pending_trade_room', incomingInvite.roomCode);
      } catch {}
    }

    // If not on /shop, navigate there first
    if (location.pathname !== '/shop') {
      navigate('/shop');
    }

    // Give a short delay if navigation is needed, then accept
    setTimeout(() => {
      acceptInvite(incomingInvite);
    }, 150);
  };

  return (
    <div className="fixed top-4 inset-x-0 z-[999999] flex justify-center px-4 pointer-events-none animate-in slide-in-from-top-4 duration-300">
      <div 
        className="pointer-events-auto w-full max-w-[420px] rounded-2xl overflow-hidden shadow-2xl flex flex-col select-none"
        style={{
          fontFamily: "'Arial Black', 'Arial Bold', Impact, Montserrat, sans-serif",
          border: '3px solid #00f0ff',
          boxShadow: '0 0 25px rgba(0, 240, 255, 0.6), 0 0 50px rgba(124, 58, 237, 0.4), inset 0 0 15px rgba(0,0,0,0.8)',
          background: '#070b16 radial-gradient(circle, rgba(255,255,255,0.08) 1.5px, transparent 1.5px)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* Top Header Bar */}
        <div className="relative bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-900 px-3.5 py-2.5 flex items-center justify-between border-b-2 border-cyan-400">
          <div className="flex items-center gap-2">
            <Handshake className="w-5 h-5 text-cyan-300 animate-pulse" />
            <span 
              className="text-white text-xs sm:text-sm font-black uppercase tracking-wider"
              style={{
                textShadow: '-1.5px -1.5px 0 #000, 1.5px -1.5px 0 #000, -1.5px 1.5px 0 #000, 1.5px 1.5px 0 #000',
              }}
            >
              {t('tradeInvite.title')}
            </span>
          </div>

          <button
            type="button"
            onClick={declineInvite}
            title="Refuser"
            className="w-7 h-7 rounded-lg bg-red-600/80 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition-transform active:scale-90"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-3.5 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            {/* Real circular profile picture avatar */}
            <Avatar className="w-12 h-12 rounded-full border-2 border-cyan-400 shadow-[0_0_12px_rgba(0,240,255,0.5)] bg-[#0d091e] flex-shrink-0 overflow-hidden">
              {incomingInvite.senderAvatar ? (
                <AvatarImage 
                  src={incomingInvite.senderAvatar} 
                  alt={incomingInvite.senderName} 
                  className="w-full h-full object-cover" 
                />
              ) : null}
              <AvatarFallback className="bg-gradient-to-tr from-purple-700 via-indigo-600 to-cyan-500 text-white font-black text-sm flex items-center justify-center w-full h-full">
                {incomingInvite.senderName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex flex-col min-w-0">
              <span 
                className="text-white text-[15px] font-black truncate leading-tight"
                style={{
                  textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                }}
              >
                {incomingInvite.senderName}
              </span>
              <span className="text-zinc-300 text-xs font-sans mt-0.5 leading-snug">
                {t('tradeInvite.wantsToTrade')}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 mt-1">
            <button
              type="button"
              onClick={declineInvite}
              className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 font-bold text-xs uppercase tracking-wider transition-all active:scale-95"
            >
              Refuser
            </button>

            <button
              type="button"
              onClick={handleAccept}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-black font-black text-xs uppercase tracking-wider shadow-[0_0_15px_rgba(34,197,94,0.6)] flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{t('tradeInvite.accept')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
