# Joker purchase flow audit

Rule: every requested joker choice must be an available card, retained in order, and delivered exactly once after all choices are complete. Failed or cancelled selection must not charge the player.

## Read and checked
- Packs → Market: single/double/triple, mixed-rarity and event jokers, including bundles, all use MarketplaceView → CardSelectorDialog → buyMarketItem → challenge. The resolver already uses fixed indices. Added server-provided eligibility, cancellation reset, originating-cycle binding and synchronous click locks.
- Challenge cashout/jackpot: the server already delivers the tier's random guaranteed card transactionally. Removed the obsolete extra joker chooser and direct user_cards insertion; results now show the actual delivered cards without issuing a second reward.
- Reward dialog → open now / keep: displays receipt cards and newly delivered inventory only. Added a synchronous use lock. Reveal is presentation only, not a second delivery.
- Profile inventory → open stored challenge pack: openingLock and server inventory consumption protect delivery; no selected joker inputs, unchanged.
- Challenge request retries / 30-second refresh / market rollover: same request ID reused on retries, state refresh does not deliver cards; choices now retain the initial cycle rather than silently buying in a later cycle.
- challenge_commit / challenge_commit_v2: wallet lock, cached receipt, unique cycle purchase, and card/inventory insertion in the same transaction preserve order and duplicates. No database changes required.
- Legacy challenge_purchase / challenge_refund: no callers in the current code; no selection resolver, unchanged.
- PackRevealFlow, free/paid packs (web, Google, Apple and moderator simulation), codes, daily-streak, milestones and advent rewards: no player joker selection; batch mapping or fixed draw loops, no increment inside candidate search. Unchanged.
- CardTradeDialog: unused legacy component, accepts one explicit card ID, not joker delivery. Unchanged.
- Admin market catalogue: edits artwork only, not player choices or delivery. Unchanged.

No settled records, permissions, settings, prices or example data were modified.

## Verification
- 9 targeted catalogue, selection and request-validation tests passed; preview build OK.
- Authenticated live market: cancelled selection, reopened, selected the same rare card three times, completed purchase; balance decreased by exactly 20,500. Three matching user_cards entries were read back, with the same purchase timestamp, and the purchased item was marked sold.
- Desktop and 393px mobile market remained rendered after purchase; no blank screen. The reward modal temporarily hides the underlying heading from accessibility queries, so persistence was independently confirmed after reopening the market.
- Event/mixed-rarity jokers covered by resolver tests; no live event was enabled for testing. Jackpot result changes checked in source; no finished run was modified or replayed.