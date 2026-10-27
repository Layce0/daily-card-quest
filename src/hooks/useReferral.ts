import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { GameCard } from '@/types/card';
import { useActiveDailyBooster } from './useActiveDailyBooster';
import { toast } from 'sonner';

export interface ReferralData {
  myReferralCode: string;
  totalReferrals: number;
  referredBy: string | null;
  hasClaimedReward: boolean;
  history: Array<{
    refereeId: string;
    date: string;
    packType: 'halloween' | 'standard';
    cardCount: number;
  }>;
}

const REFERRALS_CONFIG_KEY = 'referrals_system_data';

// Helper pour générer un code parrainage unique et propre (ex: FLIPZ-K9B2)
export const getReferralCode = (userId: string | undefined): string => {
  if (!userId) return 'FLIPZ-GUEST';
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  const part = hash.toString(36).toUpperCase().padStart(6, '0').slice(-6);
  return 'FLIPZ-' + part;
};

// Récupérer les données de parrainage de l'utilisateur
export const useReferral = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const myCode = getReferralCode(user?.id);

  const query = useQuery({
    queryKey: ['referral-info', user?.id],
    enabled: !!user?.id,
    queryFn: async (): Promise<ReferralData> => {
      if (!user?.id) {
        return {
          myReferralCode: myCode,
          totalReferrals: 0,
          referredBy: null,
          hasClaimedReward: false,
          history: [],
        };
      }

      try {
        const { data } = await (supabase as any)
          .from('app_config')
          .select('value')
          .eq('key', `${REFERRALS_CONFIG_KEY}_${user.id}`)
          .maybeSingle();

        if (data?.value) {
          const parsed = typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
          return {
            myReferralCode: myCode,
            totalReferrals: parsed.totalReferrals || 0,
            referredBy: parsed.referredBy || null,
            hasClaimedReward: !!parsed.hasClaimedReward,
            history: parsed.history || [],
          };
        }
      } catch (e) {
        console.warn('Error fetching referral data:', e);
      }

      // Fallback local storage
      try {
        const local = localStorage.getItem(`flipz_referral_${user.id}`);
        if (local) {
          return { myReferralCode: myCode, ...JSON.parse(local) };
        }
      } catch {}

      return {
        myReferralCode: myCode,
        totalReferrals: 0,
        referredBy: null,
        hasClaimedReward: false,
        history: [],
      };
    },
  });

  return {
    ...query,
    myReferralCode: myCode,
  };
};

// Tirer des cartes de récompense selon l'événement actif
// Halloween: 5 cartes du booster Halloween
// Hors événement: 15 cartes normales
export const useClaimReferralReward = () => {
  const { user } = useAuth();
  const { data: activeDailyBooster } = useActiveDailyBooster();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ referralCode }: { referralCode: string }): Promise<{ cards: GameCard[]; packType: 'halloween' | 'standard' }> => {
      if (!user) throw new Error('Vous devez être connecté.');

      const cleanCode = referralCode.trim().toUpperCase();
      const myCode = getReferralCode(user.id);

      if (cleanCode === myCode) {
        throw new Error('Vous ne pouvez pas utiliser votre propre code de parrainage !');
      }

      const isHalloween = !!activeDailyBooster?.is_daily_replacement;
      const count = isHalloween ? 5 : 15;
      const packType = isHalloween ? 'halloween' : 'standard';

      let pool: GameCard[] = [];

      if (isHalloween && activeDailyBooster?.id) {
        // Pool de cartes Halloween
        const { data: bcLinks } = await supabase
          .from('booster_cards')
          .select('card_id')
          .eq('booster_id', activeDailyBooster.id);

        const cardIds = (bcLinks || []).map((bc: any) => bc.card_id).filter(Boolean);
        if (cardIds.length > 0) {
          const { data } = await supabase
            .from('cards')
            .select('*')
            .or(`booster_id.eq.${activeDailyBooster.id},id.in.(${cardIds.join(',')})`);
          pool = (data || []) as GameCard[];
        }
      }

      // Si pas Halloween ou pool vide, prendre cartes catalogue général
      if (!pool || pool.length === 0) {
        const { data } = await supabase
          .from('cards')
          .select('*')
          .is('booster_id', null);
        pool = (data || []) as GameCard[];
      }

      if (!pool || pool.length === 0) {
        const { data } = await supabase.from('cards').select('*').limit(50);
        pool = (data || []) as GameCard[];
      }

      if (!pool || pool.length === 0) {
        throw new Error('Aucune carte disponible pour la récompense.');
      }

      // Tirage pondéré aléatoire
      const selectedCards: GameCard[] = [];
      for (let i = 0; i < count; i++) {
        selectedCards.push(pool[Math.floor(Math.random() * pool.length)]);
      }

      // Insertion dans user_cards pour le filleul
      const userCardRows = selectedCards.map(c => ({
        user_id: user.id,
        card_id: c.id,
        obtained_at: new Date().toISOString(),
      }));

      await supabase.from('user_cards').insert(userCardRows);

      // Sauvegarder l'état dans app_config pour le filleul
      const refereeData: ReferralData = {
        myReferralCode: myCode,
        totalReferrals: 0,
        referredBy: cleanCode,
        hasClaimedReward: true,
        history: [],
      };

      try {
        await (supabase as any).from('app_config').upsert({
          key: `${REFERRALS_CONFIG_KEY}_${user.id}`,
          value: JSON.stringify(refereeData),
        }, { onConflict: 'key' });
        localStorage.setItem(`flipz_referral_${user.id}`, JSON.stringify(refereeData));
      } catch (err) {
        console.warn('Error saving referee data:', err);
      }

      return { cards: selectedCards, packType };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referral-info'] });
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
    },
  });
};
