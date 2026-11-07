import coinAsset from '@/assets/challenge-coin.png.asset.json';
import { cn } from '@/lib/utils';

export const ChallengeCoin = ({ className }: { className?: string }) => (
  <img src={coinAsset.url} alt="" aria-hidden="true" draggable={false} className={cn('inline-block h-4 w-4 shrink-0 object-contain select-none', className)} />
);
