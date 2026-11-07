 # Architecture rules

 - Define provider-specific button themes with global semantic CSS tokens and Button variants to preserve recognizable branding without hardcoding colors in page styling.
 - Native social sign-in uses the published same-origin managed OAuth page, then a five-minute single-use handoff bound to a device-held SHA-256 proof; never put session tokens in deep links or bypass the managed OAuth helper.
 - Restore native sessions into the auth client before subscription bootstrap and serialize Preferences writes to preserve guest identity across restarts without stale logout races.
 - Render the challenge's central card in a single React Three Fiber canvas with local canvas textures; compare rarities in pure minigameRules and resolve guesses only after the flip completes to prevent duplicate rewards.
 - Keep the challenge inside Packs and redirect legacy /minigame links there; use global semantic challenge tokens for its interfaces so seasonal themes remain consistent.