import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Trophy, Lock, CheckCircle2, X, Users, Copy, Check, ArrowRight } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { CommunityEventConfig } from '@/hooks/useCommunityEvent';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { localizeEventDescription, localizeEventName, localizeMilestoneReward, localizeMilestoneTitle } from '@/lib/catalogI18n';
import { toast } from 'sonner';

interface CommunityEventDialogProps {
  open: boolean;
  onClose: () => void;
  config: CommunityEventConfig;
  isHalloween?: boolean;
  isChristmas?: boolean;
}

function formatDownloads(n: number, locale: string): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString(locale);
}

export const CommunityEventDialog = memo(({

  open,
  onClose,
  config,
  isHalloween = false,
  isChristmas = false,
}: CommunityEventDialogProps) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const milestones = [...(config.milestones ?? [])].sort((a, b) => a.downloads - b.downloads);
  const eventName = localizeEventName(config.name, t);
  const eventDescription = localizeEventDescription(config.description, t);
  const downloads = config.current_downloads ?? 0;

  const nextMilestone = milestones.find(m => m.downloads > downloads);
  const progressToCurrent = nextMilestone
    ? Math.min(100, (downloads / nextMilestone.downloads) * 100)
    : 100;

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(t('communityEvent.codeCopied', { code }));
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleGoToShop = (code?: string) => {
    if (code) {
      navigator.clipboard.writeText(code);
    }
    onClose();
    navigate('/shop');
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className={cn(
        'max-w-sm w-[92vw] p-0 overflow-hidden border-0 rounded-2xl',
        isHalloween
          ? 'bg-gradient-to-b from-[#1a0535] to-[#0d0019]'
          : isChristmas
            ? 'bg-gradient-to-b from-[#1d0738] via-[#120324] to-[#090014] border border-yellow-400/40 shadow-[0_0_35px_rgba(168,85,247,0.35)]'
            : 'bg-gradient-to-b from-card to-background'
      )}>
        <DialogTitle className="sr-only">{eventName}</DialogTitle>

        {/* Header */}
        <div className={cn(
          'relative px-5 pt-5 pb-4',
          isHalloween
            ? 'bg-gradient-to-r from-orange-950/50 via-purple-950/30 to-orange-950/50 border-b border-orange-500/20'
            : 'bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 border-b border-primary/15'
        )}>
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4 text-white/50" />
          </button>

          <div className="flex items-center gap-3">
            <div className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center',
              isHalloween
                ? 'bg-orange-500/20 border border-orange-500/30'
                : 'bg-primary/15 border border-primary/25'
            )}>
              <Users className={cn('w-5 h-5', isHalloween ? 'text-orange-300' : 'text-primary')} />
            </div>
            <div>
              <h2 className="font-bold text-sm text-foreground leading-tight">{eventName}</h2>
              <p className={cn('text-[11px] mt-0.5', isHalloween ? 'text-orange-200/60' : 'text-muted-foreground')}>
                {eventDescription}
              </p>
            </div>
          </div>

          {/* Compteur global de téléchargements */}
          <div className={cn(
            'mt-4 rounded-xl p-3 flex items-center gap-3',
            isHalloween ? 'bg-black/30 border border-orange-500/20' : 'bg-background/50 border border-border'
          )}>
            <Download className={cn('w-5 h-5 flex-shrink-0', isHalloween ? 'text-orange-400' : 'text-primary')} />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className={cn('text-xl font-black tabular-nums', isHalloween ? 'text-orange-200' : 'text-foreground')}>
                  {formatDownloads(downloads, i18n.language)}
                </span>
                {nextMilestone && (
                  <span className={cn('text-[11px]', isHalloween ? 'text-orange-300/60' : 'text-muted-foreground')}>
                    / {formatDownloads(nextMilestone.downloads, i18n.language)}
                  </span>
                )}
              </div>
              <p className={cn('text-[10px] mt-0.5', isHalloween ? 'text-orange-200/50' : 'text-muted-foreground')}>
                {t('communityEvent.downloadsStore')}
              </p>

              {/* Barre de progression vers le prochain palier */}
              {nextMilestone && (
                <div className={cn('mt-2 h-2 rounded-full overflow-hidden', isHalloween ? 'bg-orange-950/80' : 'bg-muted')}>
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-1000',
                      isHalloween
                        ? 'bg-gradient-to-r from-orange-600 via-amber-500 to-orange-400'
                        : 'bg-gradient-to-r from-primary via-yellow-500 to-primary'
                    )}
                    style={{ width: `${progressToCurrent}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Liste des paliers */}
        <div className="px-4 py-4 space-y-3 max-h-[55vh] overflow-y-auto">
          {milestones.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-8">
              {t('communityEvent.noMilestones')}
            </p>
          ) : (
            milestones.map((milestone, idx) => {
              const unlocked = downloads >= milestone.downloads;
              const isNext = milestone.id === nextMilestone?.id;

              return (
                <div
                  key={milestone.id}
                  className={cn(
                    'relative flex items-start gap-3 p-3 rounded-xl border transition-all duration-300',
                    unlocked
                      ? isHalloween
                        ? 'bg-orange-500/10 border-orange-500/30'
                        : 'bg-primary/10 border-primary/25'
                      : isNext
                        ? isHalloween
                          ? 'bg-orange-950/40 border-orange-500/20 ring-1 ring-orange-500/30'
                          : 'bg-card border-border ring-1 ring-primary/20'
                        : isHalloween
                          ? 'bg-black/20 border-white/5'
                          : 'bg-muted/30 border-border/50'
                  )}
                >
                  {/* Icône état */}
                  <div className={cn(
                    'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-base',
                    unlocked
                      ? isHalloween ? 'bg-orange-500/20' : 'bg-primary/15'
                      : 'bg-white/5'
                  )}>
                    {unlocked ? (
                      <span>{milestone.icon || '🎁'}</span>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-muted-foreground/50" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn(
                        'text-xs font-bold',
                        unlocked
                          ? isHalloween ? 'text-orange-200' : 'text-foreground'
                          : 'text-muted-foreground'
                      )}>
                        {milestone.title ? localizeMilestoneTitle(milestone.title, t) : t('communityEvent.milestone', { n: idx + 1 })}
                      </span>
                      <span className={cn(
                        'text-[10px] font-semibold flex items-center gap-1 flex-shrink-0',
                        unlocked
                          ? isHalloween ? 'text-orange-400' : 'text-primary'
                          : 'text-muted-foreground/60'
                      )}>
                        <Download className="w-3 h-3" />
                        {formatDownloads(milestone.downloads, i18n.language)}
                      </span>
                    </div>

                    <p className={cn(
                      'text-[11px] mt-0.5',
                      unlocked
                        ? isHalloween ? 'text-orange-100/80' : 'text-foreground/80'
                        : 'text-muted-foreground/70'
                    )}>
                      {localizeMilestoneReward(milestone.id, milestone.reward, t)}
                    </p>

                    {/* Zone de code promo : Débloqué vs Verrouillé */}
                    {milestone.reward_code && (
                      <div className="mt-2 flex items-center flex-wrap gap-2">
                        {unlocked ? (
                          <>
                            <button
                              onClick={() => handleCopyCode(milestone.reward_code!)}
                              className={cn(
                                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all active:scale-95 cursor-pointer shadow-sm',
                                isHalloween
                                  ? 'bg-orange-500/20 text-orange-200 border border-orange-500/40 hover:bg-orange-500/30'
                                  : 'bg-primary/20 text-primary border border-primary/40 hover:bg-primary/30'
                              )}
                              title={t('communityEvent.copyToClipboard')}
                            >
                              <Trophy className="w-3 h-3" />
                              <span>{milestone.reward_code}</span>
                              {copiedCode === milestone.reward_code ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3 opacity-60" />
                              )}
                            </button>

                            <button
                              onClick={() => handleGoToShop(milestone.reward_code)}
                              className="text-[10px] font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 transition-colors"
                            >
                              {t('communityEvent.useInShop')} <ArrowRight className="w-2.5 h-2.5" />
                            </button>
                          </>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono text-muted-foreground/70 bg-black/20 border border-white/5">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{t('communityEvent.codeUnlockedAt', { count: milestone.downloads })}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Barre de progression vers ce palier (si c'est le prochain) */}
                    {isNext && !unlocked && (
                      <div className={cn('mt-2 h-1 rounded-full overflow-hidden', isHalloween ? 'bg-orange-950' : 'bg-muted')}>
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-1000',
                            isHalloween
                              ? 'bg-gradient-to-r from-orange-600 to-amber-400'
                              : 'bg-gradient-to-r from-primary to-yellow-400'
                          )}
                          style={{ width: `${progressToCurrent}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Badge débloqué */}
                  {unlocked && (
                    <CheckCircle2 className={cn(
                      'flex-shrink-0 w-4 h-4 mt-0.5',
                      isHalloween ? 'text-orange-400' : 'text-primary'
                    )} />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className={cn(
          'px-5 py-3 text-center border-t flex items-center justify-between',
          isHalloween ? 'border-orange-500/10' : 'border-border/50'
        )}>
          <p className="text-[10px] text-muted-foreground/60">
            {t('communityEvent.downloadsStoreTitle')}
          </p>
          <button
            onClick={() => handleGoToShop()}
            className={cn(
              'text-[11px] font-bold inline-flex items-center gap-1 hover:underline',
              isHalloween ? 'text-orange-400' : 'text-primary'
            )}
          >
            {t('communityEvent.shopCodes')} <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
});

CommunityEventDialog.displayName = 'CommunityEventDialog';
