 # Architecture rules

 - Define provider-specific button themes with global semantic CSS tokens and Button variants to preserve recognizable branding without hardcoding colors in page styling.
 - Native social sign-in uses the published same-origin managed OAuth page, then a five-minute single-use handoff bound to a device-held SHA-256 proof; never put session tokens in deep links or bypass the managed OAuth helper.
 - Restore native sessions into the auth client before subscription bootstrap and serialize Preferences writes to preserve guest identity across restarts without stale logout races.