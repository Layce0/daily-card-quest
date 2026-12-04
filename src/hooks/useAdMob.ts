import { useState, useCallback, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { AdMob, RewardAdPluginEvents, AdmobConsentStatus } from '@capacitor-community/admob';
import type { RewardAdOptions } from '@capacitor-community/admob';
import { MaxAdContentRating } from '@capacitor-community/admob';

// ---------------------------------------------------------------------------
// Configuration des unités publicitaires
// ---------------------------------------------------------------------------
const ADMOB_APP_ID = 'ca-app-pub-6710624405927150~1172824240';
const REWARDED_AD_UNIT_IOS = 'ca-app-pub-6710624405927150/1387023183';
const REWARDED_AD_UNIT_ANDROID = 'ca-app-pub-6710624405927150/1148212433';

// Unités de test officielles Google (mode test admin / dev uniquement)
const TEST_REWARDED_AD_UNIT_IOS = 'ca-app-pub-3940256099942544/1712485313';
const TEST_REWARDED_AD_UNIT_ANDROID = 'ca-app-pub-3940256099942544/5224354917';

const PREPARE_TIMEOUT_MS = 8000;
const SHOW_TIMEOUT_MS = 120000;
const CONSENT_TIMEOUT_MS = 5000;
const ATT_TIMEOUT_MS = 8000;
const INIT_TIMEOUT_MS = 8000;

const withTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
  Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`[AdMob] ${label} timeout`)), ms)
    ),
  ]);

// ---------------------------------------------------------------------------
// Initialisation (une seule fois par session native)
// ---------------------------------------------------------------------------
let initPromise: Promise<boolean> | null = null;

const ensureAdMobInitialized = (isTesting: boolean): Promise<boolean> => {
  if (!Capacitor.isNativePlatform()) return Promise.resolve(false);
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      // 1. Demande de consentement RGPD / UMP (obligatoire en Europe), bornée dans le temps
      try {
        const consentInfo = await withTimeout(
          AdMob.requestConsentInfo(),
          CONSENT_TIMEOUT_MS,
          'requestConsentInfo'
        );
        if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
          await withTimeout(
            AdMob.showConsentForm(),
            15000,
            'showConsentForm'
          );
        }
      } catch (consentError) {
        console.warn('[AdMob] UMP Consent error or not required:', consentError);
      }

      // 2. Sur iOS : Demande de consentement ATT séquentielle après UMP (sans collision avec AppDelegate)
      if (Capacitor.getPlatform() === 'ios') {
        try {
          await withTimeout(
            AdMob.requestTrackingAuthorization(),
            ATT_TIMEOUT_MS,
            'requestTrackingAuthorization'
          );
        } catch (e) {
          console.warn('[AdMob] ATT request failed or unsupported:', e);
        }
      }

      // 3. Initialisation du SDK AdMob avec restriction du contenu publicitaire
      await withTimeout(
        AdMob.initialize({
          initializeForTesting: isTesting,
          maxAdContentRating: MaxAdContentRating.General,
          tagForChildDirectedTreatment: false,
          tagForUnderAgeOfConsent: false,
        }),
        INIT_TIMEOUT_MS,
        'initialize'
      );
      console.log('[AdMob] Initialized');
      return true;
    } catch (error) {
      console.error('[AdMob] Initialization failed:', error);
      initPromise = null;
      return false;
    }
  })();

  return initPromise;
};

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export const useAdMob = () => {
  const [isLoading, setIsLoading] = useState(false);
  const isNative = Capacitor.isNativePlatform();
  const isTestMode = import.meta.env.DEV;

  // État de préchargement de la vidéo récompensée
  const isAdReadyRef = useRef<boolean>(false);
  const [isAdReady, setIsAdReady] = useState<boolean>(false);
  const preloadPromiseRef = useRef<Promise<boolean> | null>(null);
  const retryAttemptRef = useRef<number>(0);
  const preloadRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getAdOptions = useCallback((): RewardAdOptions => {
    const platform = Capacitor.getPlatform();
    const adId = isTestMode
      ? platform === 'ios' ? TEST_REWARDED_AD_UNIT_IOS : TEST_REWARDED_AD_UNIT_ANDROID
      : platform === 'ios' ? REWARDED_AD_UNIT_IOS : REWARDED_AD_UNIT_ANDROID;
    return { adId, isTesting: isTestMode };
  }, [isTestMode]);

  // Fonction de préchargement automatique en tâche de fond (dédupliquée)
  const preloadRewardedAd = useCallback((): Promise<boolean> => {
    if (!isNative) return Promise.resolve(false);
    if (isAdReadyRef.current) return Promise.resolve(true);
    if (preloadPromiseRef.current) return preloadPromiseRef.current;

    const task = (async () => {
      const initialized = await ensureAdMobInitialized(isTestMode);
      if (!initialized) return false;

      try {
        console.log('[AdMob] Preloading rewarded video in background...');
        await withTimeout(
          AdMob.prepareRewardVideoAd(getAdOptions()),
          PREPARE_TIMEOUT_MS,
          'preloadRewardVideoAd'
        );
        isAdReadyRef.current = true;
        retryAttemptRef.current = 0;
        setIsAdReady(true);
        console.log('[AdMob] Rewarded video successfully preloaded & ready!');
        return true;
      } catch (error) {
        retryAttemptRef.current += 1;
        const retryDelay = Math.min(20_000, 3000 * retryAttemptRef.current);
        console.warn(`[AdMob] Preload failed (retrying in ${retryDelay / 1000}s):`, error);
        isAdReadyRef.current = false;
        setIsAdReady(false);
        if (preloadRetryTimerRef.current) clearTimeout(preloadRetryTimerRef.current);
        preloadRetryTimerRef.current = setTimeout(() => {
          void preloadRewardedAd();
        }, retryDelay);
        return false;
      } finally {
        preloadPromiseRef.current = null;
      }
    })();

    preloadPromiseRef.current = task;
    return task;
  }, [isNative, isTestMode, getAdOptions]);

  // Initialise et lance le préchargement dès l'arrivée sur l'app
  useEffect(() => {
    if (isNative) {
      void preloadRewardedAd();
    }
    return () => {
      if (preloadRetryTimerRef.current) {
        clearTimeout(preloadRetryTimerRef.current);
      }
    };
  }, [isNative, preloadRewardedAd]);

  // -------------------- Fausse pub web (aperçu / tests) --------------------
  const [showFakeAd, setShowFakeAd] = useState(false);
  const [fakeAdCountdown, setFakeAdCountdown] = useState(5);
  const fakeAdResolveRef = useRef<((val: boolean) => void) | null>(null);
  const fakeAdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const finishFakeAd = useCallback((result: boolean) => {
    if (fakeAdIntervalRef.current) {
      clearInterval(fakeAdIntervalRef.current);
      fakeAdIntervalRef.current = null;
    }
    setShowFakeAd(false);
    setIsLoading(false);
    fakeAdResolveRef.current?.(result);
    fakeAdResolveRef.current = null;
  }, []);

  const dismissFakeAd = useCallback(() => finishFakeAd(true), [finishFakeAd]);

  const showFakeRewardedAd = useCallback((): Promise<boolean> => {
    setIsLoading(true);
    setFakeAdCountdown(5);
    setShowFakeAd(true);

    return new Promise<boolean>((resolve) => {
      fakeAdResolveRef.current = resolve;
      let count = 5;
      fakeAdIntervalRef.current = setInterval(() => {
        count--;
        setFakeAdCountdown(count);
        if (count <= 0) finishFakeAd(true);
      }, 1000);
    });
  }, [finishFakeAd]);

  // ------------------------- Pub rewarded native ---------------------------
  const showNativeRewardedAd = useCallback(async (): Promise<boolean> => {
    const initialized = await ensureAdMobInitialized(isTestMode);
    if (!initialized) {
      return false;
    }

    // Si un préchargement est déjà en cours, l'attendre au lieu de lancer un second prepare en parallèle
    if (preloadPromiseRef.current) {
      await preloadPromiseRef.current;
    }

    return new Promise<boolean>(async (resolve) => {
      let settled = false;
      let rewardEarned = false;
      let adShowed = false;
      let isPreparing = false;
      let dismissTimeout: ReturnType<typeof setTimeout> | null = null;
      let postRewardFallbackTimer: ReturnType<typeof setTimeout> | null = null;
      let safetyTimer: ReturnType<typeof setTimeout> | null = null;
      const handles: PluginListenerHandle[] = [];

      const cleanup = () => {
        if (dismissTimeout) {
          clearTimeout(dismissTimeout);
          dismissTimeout = null;
        }
        if (postRewardFallbackTimer) {
          clearTimeout(postRewardFallbackTimer);
          postRewardFallbackTimer = null;
        }
        if (safetyTimer) {
          clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        handles.forEach((h) => h.remove().catch(() => {}));
        handles.length = 0;
      };

      const settle = (result: boolean) => {
        if (settled) return;
        settled = true;
        cleanup();
        setIsLoading(false);
        isAdReadyRef.current = false;
        setIsAdReady(false);
        void preloadRewardedAd();
        resolve(result);
      };

      const schedulePostRewardFallback = () => {
        if (postRewardFallbackTimer || settled) return;
        // Attend normalement Dismissed pour ne pas démarrer le pack sous la pub encore affichée,
        // avec filet de sécurité si l'événement Dismissed n'est pas relayé.
        postRewardFallbackTimer = setTimeout(() => {
          settle(true);
        }, 4000);
      };

      // 1. Enregistrement de tous les listeners
      try {
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.Showed, () => {
            adShowed = true;
          }),
          await AdMob.addListener(RewardAdPluginEvents.Rewarded, (reward) => {
            console.log('[AdMob] User rewarded event received:', reward);
            rewardEarned = true;
            if (dismissTimeout) {
              clearTimeout(dismissTimeout);
              dismissTimeout = null;
              settle(true);
            } else {
              schedulePostRewardFallback();
            }
          }),
          await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
            console.log('[AdMob] Ad dismissed by user, earned so far:', rewardEarned);
            if (rewardEarned) {
              settle(true);
              return;
            }
            // Période de grâce de 2s pour le pont Capacitor iOS/Android
            if (!dismissTimeout) {
              dismissTimeout = setTimeout(() => {
                console.log('[AdMob] Dismiss grace timeout ended, rewardEarned:', rewardEarned);
                settle(rewardEarned);
              }, 2000);
            }
          }),
          await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, (error) => {
            console.warn('[AdMob] FailedToLoad:', error);
            if (isPreparing && !adShowed) {
              settle(false);
            }
          }),
          await AdMob.addListener(RewardAdPluginEvents.FailedToShow, (error) => {
            console.warn('[AdMob] FailedToShow:', error);
            isAdReadyRef.current = false;
            setIsAdReady(false);
            if (!rewardEarned) {
              settle(false);
            }
          }),
        );
      } catch (e) {
        console.warn('[AdMob] addListener failed:', e);
        settle(false);
        return;
      }

      const prepareNow = async (): Promise<boolean> => {
        isPreparing = true;
        try {
          console.log('[AdMob] Preparing reward video ad...');
          await withTimeout(
            AdMob.prepareRewardVideoAd(getAdOptions()),
            PREPARE_TIMEOUT_MS,
            'prepareRewardVideoAd'
          );
          isAdReadyRef.current = true;
          setIsAdReady(true);
          return true;
        } catch (error) {
          console.warn('[AdMob] prepare failed:', error);
          isAdReadyRef.current = false;
          setIsAdReady(false);
          return false;
        } finally {
          isPreparing = false;
        }
      };

      // 2. Si pas déjà préchargée, on la prépare maintenant
      if (!isAdReadyRef.current) {
        const prepared = await prepareNow();
        if (!prepared) {
          settle(false);
          return;
        }
      }

      if (settled) { cleanup(); return; }

      // Démarre le timer de sécurité uniquement au moment de l'affichage (120s pour pubs longues iOS)
      safetyTimer = setTimeout(() => {
        console.warn('[AdMob] show safety timeout — settle with earned reward:', rewardEarned);
        settle(rewardEarned);
      }, SHOW_TIMEOUT_MS);

      const attemptShow = async (): Promise<boolean> => {
        console.log('[AdMob] Showing reward video ad...');
        const rewardItem = await AdMob.showRewardVideoAd();
        console.log('[AdMob] showRewardVideoAd resolved with:', rewardItem);
        if (rewardItem && typeof rewardItem === 'object') {
          rewardEarned = true;
          if (dismissTimeout) {
            clearTimeout(dismissTimeout);
            dismissTimeout = null;
            settle(true);
          } else {
            schedulePostRewardFallback();
          }
        }
        return true;
      };

      // 3. Affichage (avec 1 retry automatique si l'annonce préchargée avait expiré)
      try {
        await attemptShow();
      } catch (error) {
        console.warn('[AdMob] showRewardVideoAd error:', error);
        if (rewardEarned) {
          settle(true);
          return;
        }
        if (!adShowed && !settled) {
          isAdReadyRef.current = false;
          setIsAdReady(false);
          const reprepared = await prepareNow();
          if (reprepared && !settled) {
            try {
              await attemptShow();
              return;
            } catch (retryErr) {
              console.warn('[AdMob] retry showRewardVideoAd error:', retryErr);
            }
          }
        }
        if (rewardEarned) {
          settle(true);
        } else if (!adShowed) {
          settle(false);
        } else if (!dismissTimeout) {
          dismissTimeout = setTimeout(() => {
            settle(rewardEarned);
          }, 2000);
        }
      }
    });
  }, [isTestMode, getAdOptions, preloadRewardedAd]);

  // ------------------------------- API publique ----------------------------
  const showRewardedAd = useCallback(async (): Promise<boolean> => {
    if (isLoading) return false;

    if (!isNative) {
      return showFakeRewardedAd();
    }

    setIsLoading(true);
    try {
      return await showNativeRewardedAd();
    } catch (error) {
      console.warn('[AdMob] unexpected error — no reward granted:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, isNative, showFakeRewardedAd, showNativeRewardedAd]);

  return { 
    showRewardedAd, 
    isLoading, 
    isNative, 
    showFakeAd,
    fakeAdCountdown,
    dismissFakeAd,
    isAdReady
  };
};
