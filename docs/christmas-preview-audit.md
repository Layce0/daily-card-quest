# Christmas preview audit

## Rule
Every page must compile and render without an incomplete Christmas element preventing the application from starting.

## Checked locations
- `AdventCalendarBadge`: restored effect cleanup, active-event guard, counters and navigation; clicked from `/` to `/noel` with the injected session.
- `AdventCalendar`: restored missing seasonal styles and stable scene height. Inspected at 406×747 and 1280×1800. Opened gift 1 through all three animation stages and closed without claiming.
- `ChristmasThemeOverlay`: read canvas lifecycle and reduced-motion guard; no incomplete syntax found. Shared scenic presentation styled.
- `AdventOpeningDialog`: read state, preload, reset and render paths; animation exercised through reward preview. No reward was claimed.
- `AdventDoorCard`, `SceneNumberedGift`, `ChristmasCardSnowOverlay`: read alternate gift/card implementations; no incomplete syntax found. Not independently rendered in the browser.
- `App`: read seasonal wrapper and route table; removed literal escape text between routes. `/index` is not a declared route; the actual home entry is `/`.
- `Index`, `IndexHalloween`: inspected shared calendar entry usage and seasonal selection. Home navigation exercised; both seasonal variants were not forced separately.
- Shared CSS and Button: missing seasonal classes restored; current preview diagnostics report build OK.
- Collection, Packs, Shop and Profile: opened with the injected session; no page errors observed. Their purchasing or collection mutations were not exercised.
- `useAdventCalendar` and `claim-advent`: read availability and reward paths; unchanged. No database migration or background job is implicated by the frontend syntax failure. No server claim was executed and no stored record, permission or event setting was modified.

## Remaining limits
The gift-dialog visual redesign is unfinished. Native device rendering, production publishing and actual reward delivery were not verified in this sweep. Historical roadmap tasks about market-price verification and the challenge database limit remain outside this preview-error fix.