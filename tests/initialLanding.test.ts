import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getInitialLandingTarget,
  hasHandledInitialLanding,
  markInitialLandingHandled,
  resetInitialLanding,
} from '../src/lib/initialLanding.ts';

test('getInitialLandingTarget waits while auth or card availability is loading', () => {
  resetInitialLanding();
  assert.equal(
    getInitialLandingTarget({
      userId: 'user-1',
      authLoading: true,
      storedCards: 0,
      hasCollected: undefined,
      onboardingCompleted: true,
    }),
    null
  );
  assert.equal(
    getInitialLandingTarget({
      userId: undefined,
      authLoading: false,
      storedCards: 0,
      hasCollected: true,
      onboardingCompleted: true,
    }),
    null
  );
  assert.equal(
    getInitialLandingTarget({
      userId: 'user-1',
      authLoading: false,
      storedCards: 0,
      hasCollected: undefined,
      onboardingCompleted: true,
    }),
    null
  );
});

test('getInitialLandingTarget sends players with no cards to /minigame and players with cards to /', () => {
  resetInitialLanding();
  assert.equal(
    getInitialLandingTarget({
      userId: 'user-1',
      authLoading: false,
      storedCards: 0,
      hasCollected: true,
      onboardingCompleted: true,
    }),
    '/minigame'
  );
  assert.equal(
    getInitialLandingTarget({
      userId: 'user-1',
      authLoading: false,
      storedCards: 1,
      hasCollected: false,
      onboardingCompleted: true,
    }),
    '/'
  );
  assert.equal(
    getInitialLandingTarget({
      userId: 'user-1',
      authLoading: false,
      storedCards: 2,
      hasCollected: false,
      onboardingCompleted: true,
    }),
    '/'
  );
});

test('getInitialLandingTarget keeps new onboarding users on / and only redirects once per login session', () => {
  resetInitialLanding();
  assert.equal(
    getInitialLandingTarget({
      userId: 'user-1',
      authLoading: false,
      storedCards: 0,
      hasCollected: true,
      onboardingCompleted: false,
    }),
    '/'
  );

  markInitialLandingHandled('user-1');
  assert.equal(hasHandledInitialLanding('user-1'), true);
  assert.equal(
    getInitialLandingTarget({
      userId: 'user-1',
      authLoading: false,
      storedCards: 0,
      hasCollected: true,
      onboardingCompleted: true,
    }),
    '/'
  );

  // Signing out resets handled state so next sign-in checks again
  resetInitialLanding();
  assert.equal(hasHandledInitialLanding('user-1'), false);
  assert.equal(
    getInitialLandingTarget({
      userId: 'user-1',
      authLoading: false,
      storedCards: 0,
      hasCollected: true,
      onboardingCompleted: true,
    }),
    '/minigame'
  );
});
