import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { FlipStreakGame } from './FlipStreakGame';
import { MarketplaceView } from './MarketplaceView';
import './challenge.css';

export const MinigameSection = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  const activeTab = searchParams.get('tab') === 'marche' ? 'market' : 'game';

  if (isLoading) {
    return (
      <div role="status" className="flex h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> {t('common.loading')}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 p-4 text-center">
        <p className="text-sm text-muted-foreground">{t('minigame.errorLoginRequired')}</p>
        <Button onClick={() => navigate('/auth')}>{t('shop.login')}</Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto">
      {activeTab === 'game' ? (
        <FlipStreakGame onMarket={() => setSearchParams({ tab: 'marche' })} />
      ) : (
        <MarketplaceView />
      )}
    </div>
  );
};
