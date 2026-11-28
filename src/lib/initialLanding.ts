const ONBOARDING_KEY = 'flipz_onboarding_done';

let handledUserId: string | null = null;

export function hasHandledInitialLanding(userId: string): boolean {
  return handledUserId === userId;
}

export function markInitialLandingHandled(userId: string): void {
  handledUserId = userId;
}

export function resetInitialLanding(): void {
  handledUserId = null;
}

export function isOnboardingCompleted(): boolean {
  try {
    return Boolean(localStorage.getItem(ONBOARDING_KEY));
  } catch {
    return true;
  }
}

export interface InitialLandingParams {
  userId?: string;
  authLoading: boolean;
  storedCards: number;
  hasCollected: boolean | undefined;
  isError?: boolean;
  onboardingCompleted?: boolean;
}

/**
 * Decides where an authenticated player should land when opening the app or signing in:
 * - Returns null while auth or card availability is still loading.
 * - Returns '/minigame' if no daily card/booster is ready to flip.
 * - Returns '/' if at least one card is ready, onboarding is pending, or initial landing was already handled.
 */
export function getInitialLandingTarget(params: InitialLandingParams): '/' | '/minigame' | null {
  const {
    userId,
    authLoading,
    storedCards,
    hasCollected,
    isError = false,
    onboardingCompleted = isOnboardingCompleted(),
  } = params;

  if (authLoading || !userId) return null;
  if (hasHandledInitialLanding(userId)) return '/';
  if (!onboardingCompleted) return '/';
  if (isError) return '/';
  if (hasCollected === undefined) return null;

  return storedCards > 0 ? '/' : '/minigame';
}
