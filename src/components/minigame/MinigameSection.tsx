import { useSearchParams } from 'react-router-dom';
import { FlipStreakGame } from './FlipStreakGame';
import { MarketplaceView } from './MarketplaceView';

export const MinigameSection = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'marche' ? 'market' : 'game';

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
