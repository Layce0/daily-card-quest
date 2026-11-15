import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { GameCard } from '@/types/card';
import { toast } from 'sonner';

export interface ReferralData {
  myReferralCode: string;
  totalReferrals: number;
  referredBy: string | null;
  hasClaimedReward: boolean;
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

/* ────────────────────────────────────────────────────────────
   Hook: useReferral (Simple & Direct)
   ──────────────────────────────────────────────────────────── */
export const useReferral = () => {
  const { user } = useAuth();
  const myCode = getReferralCode(user?.id);

  const query = useQuery({
    queryKey: ['referral-info', user?.id],
    enabled: !!user?.id,
    queryFn: async (): Promise<ReferralData> => {
      const defaultData: ReferralData = {
        myReferralCode: myCode,
        totalReferrals: 0,
        referredBy: null,
        hasClaimedReward: false,
      };

      if (!user?.id) return defaultData;

      // Enregistrer l'association code -> userId
      try {
        (supabase as any).from('app_config').upsert({
          key: `referral_code_map_${myCode}`,
          value: JSON.stringify({ userId: user.id }),
          updated_at: new Date().toISOString(),
        }, { onConflict: 'key' }).then(() => {});
      } catch {}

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
          };
        }
      } catch {}

      try {
        const local = localStorage.getItem(`flipz_referral_${user.id}`);
        if (local) {
          const parsed = JSON.parse(local);
          return {
            myReferralCode: myCode,
            totalReferrals: parsed.totalReferrals || 0,
            referredBy: parsed.referredBy || null,
            hasClaimedReward: !!parsed.hasClaimedReward,
          };
        }
      } catch {}

      return defaultData;
    },
  });

  return {
    ...query,
    myReferralCode: myCode,
  };
};

/* ────────────────────────────────────────────────────────────
   Hook: Valider un code parrain (15 cartes pour le filleul)
   ──────────────────────────────────────────────────────────── */
export const useClaimReferralReward = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ referralCode }: { referralCode: string }): Promise<{ cards: GameCard[]; count: number }> => {
      if (!user) throw new Error('Vous devez être connecté.');

      const cleanCode = referralCode.trim().toUpperCase();
      const myCode = getReferralCode(user.id);

      if (cleanCode === myCode) {
        throw new Error('Vous ne pouvez pas utiliser votre propre code !');
      }

      // Tirage de 15 cartes
      let pool: GameCard[] = [];
      try {
        const { data } = await supabase.from('cards').select('*').limit(60);
        pool = (data || []) as GameCard[];
      } catch {}

      if (!pool || pool.length === 0) {
        throw new Error('Aucune carte disponible.');
      }

      const selectedCards: GameCard[] = [];
      for (let i = 0; i < 15; i++) {
        selectedCards.push(pool[Math.floor(Math.random() * pool.length)]);
      }

      // Attribuer les cartes au filleul
      const rows = selectedCards.map(c => ({
        user_id: user.id,
        card_id: c.id,
        obtained_at: new Date().toISOString(),
      }));
      await supabase.from('user_cards').insert(rows);

      // Marquer le filleul comme parrainé
      const refereeData: ReferralData = {
        myReferralCode: myCode,
        totalReferrals: 0,
        referredBy: cleanCode,
        hasClaimedReward: true,
      };

      try {
        await (supabase as any).from('app_config').upsert({
          key: `${REFERRALS_CONFIG_KEY}_${user.id}`,
          value: JSON.stringify(refereeData),
          updated_at: new Date().toISOString(),
        }, { onConflict: 'key' });
        localStorage.setItem(`flipz_referral_${user.id}`, JSON.stringify(refereeData));
      } catch {}

      // Incrémenter le compteur du parrain
      try {
        const { data: mapData } = await (supabase as any)
          .from('app_config')
          .select('value')
          .eq('key', `referral_code_map_${cleanCode}`)
          .maybeSingle();

        if (mapData?.value) {
          const map = typeof mapData.value === 'string' ? JSON.parse(mapData.value) : mapData.value;
          const referrerUserId = map.userId;

          if (referrerUserId) {
            const { data: refConfig } = await (supabase as any)
              .from('app_config')
              .select('value')
              .eq('key', `${REFERRALS_CONFIG_KEY}_${referrerUserId}`)
              .maybeSingle();

            let count = 0;
            if (refConfig?.value) {
              const parsed = typeof refConfig.value === 'string' ? JSON.parse(refConfig.value) : refConfig.value;
              count = parsed.totalReferrals || 0;
            }

            await (supabase as any).from('app_config').upsert({
              key: `${REFERRALS_CONFIG_KEY}_${referrerUserId}`,
              value: JSON.stringify({
                myReferralCode: cleanCode,
                totalReferrals: count + 1,
                hasClaimedReward: true,
              }),
              updated_at: new Date().toISOString(),
            }, { onConflict: 'key' });
          }
        }
      } catch {}

      return { cards: selectedCards, count: 15 };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referral-info'] });
      queryClient.invalidateQueries({ queryKey: ['user-cards'] });
      queryClient.invalidateQueries({ queryKey: ['user-card-stats'] });
    },
  });
};
