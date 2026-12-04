 # Architecture rules

 - Christmas presentation uses global seasonal tokens and the Christmas Button variant; retain original gift artwork and existing claim handlers so visual changes never alter rewards or availability.
 - Use one shared non-interactive seasonal snow canvas above page content and below dialogs; pause it when hidden and respect reduced motion to keep decoration lightweight and controls accessible.

 - Define provider-specific button themes with global semantic CSS tokens and Button variants to preserve recognizable branding without hardcoding colors in page styling.
 - Native social sign-in uses the published same-origin managed OAuth page, then a five-minute single-use handoff bound to a device-held SHA-256 proof; never put session tokens in deep links or bypass the managed OAuth helper.
 - Restore native sessions into the auth client before subscription bootstrap and serialize Preferences writes to preserve guest identity across restarts without stale logout races.
 - Render challenge reveals as two CSS 3D compositor-backed faces with decoded original artwork and a completion callback; compare rarities in pure minigameRules and resolve guesses only after the flip completes to prevent duplicate rewards.
 - Reuse ChallengeArtwork on both challenge faces and the reference card, with an uncropped original over a decorative blurred duplicate, so arbitrary image proportions fill the card without losing content.
 - Reuse a non-interactive ChallengeCardFace with localized collection-style title, description and rarity on both revealed cards; keep hidden-card information inaccessible before the guess to avoid leaking the answer.
 - Keep the challenge inside Packs and redirect legacy /minigame links there; use global semantic challenge tokens for its interfaces so seasonal themes remain consistent.
 - Resolve the challenge coin through its asset pointer first, with a published-origin fallback for localhost/native delivery, so the same original artwork remains portable.
 - Challenge mutations use authenticated Edge Functions and a service-only transactional commit with request IDs; wallet locks, run versions and persistent inventory prevent duplicate payouts or partial purchases.
 - Resolve joker selections by fixed selection index in the shared joker resolver, never by incrementing inside a pool search; candidate order must not skip choices or reject valid purchases.
 - Joker selectors use server-provided eligible card IDs and retain the originating market cycle; terminal challenge rewards display the delivered receipt, never a second client-side claim.
 - Market price overrides live in an admin-write/player-read table and use shared price validation; challenge loads authoritative prices and rejects changed quotes before charging, leaving settled receipts unchanged.
 - Challenge potions are activated server-side and their boosts use interpolated administrator probability tables; never trust phone-local values for server rewards.
 - Daily streak expiry uses last_collection_at rather than updated_at because inventory/shield updates must not restart the collection window.
 - Scope player app_config reads to allowlisted shared display settings and the caller's referral-history key; unknown settings and referral-code mappings remain admin-only to prevent cross-player disclosure.
 - Administrator booster gifts are drawn and stored server-side in challenge_inventory by the manage-user-account function with shared request validation; the client never supplies cards, quantities or rewards for a gift.
 - Advent claims require the deployed receipt column and service-only atomic claim RPC; keep this schema contract synchronized with claim-advent so retries cannot duplicate deliveries.
 - Home event/Christmas booster claims commit through the service-only collect_booster_cards RPC (profile lock, cooldown check, card inserts and cooldown update in one transaction); never write the cooldown and the cards in separate requests, so a failed delivery cannot consume a booster.
