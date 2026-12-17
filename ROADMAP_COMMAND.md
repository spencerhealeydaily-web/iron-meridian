# Iron Meridian · Command and city campaign

## Resume here
Work from the latest GitHub main plus any outstanding gameplay/watchfloor branch. Check git status, git log and the current PR before editing. Preserve the vehicle art, existing campaigns, objective anchors and simulation clock. The earlier office, atlas and local operations shipped in PR #8. This file tracks the follow-up request. Check boxes only after testing the player path.

## Release 1 · Rooms, city building and orders
- [x] Close the topmost sheet on outside click, close button or Escape. Restore the same office or Situation Room and keep the computer open when appropriate.
- [x] Zoom into the Situation Room wall map. Give it a neon radar look, playable selection, movement and attack, and a return to the Situation Room.
- [x] Match the intelligence display to the adjacent monitors and populate it with live data.
- [x] Open modern city-building lots for friendly provinces and objective attacks in hostile provinces. Keep real construction, upgrades, ownership, geography and zoom controls.
- [x] Animate committed routes until arrival or cancellation without revealing opponents' orders.
- [x] Expose patrol for suitable aircraft and independently command expendable drones against eligible targets.
- [x] Verify saves, simulation, desktop, touch, Cloudflare production and the return path.

## Release 2 · Formations and international basing
- [x] Audit training and automatic grouping for every combined unit. Define required support as data, quote combined time, cost and personnel, queue and cancel atomically, deliver together and keep components together through movement, splitting, merging, losses and save/load. Verify engineer formations first, then all eligible player and AI formations.
- [x] Audit existing overseas deployments and access rules. Model host consent, garrisons, readiness, supply, withdrawal when access ends and AI budgets. Apply the same rules to every nation. Use illustrative campaign data and preserve existing saves. Test allied, neutral, hostile and revoked-access cases.

## Release 3 · Strategic infrastructure
- [x] Audit current silo, mobile launcher, missile defense, research and strike systems. Connect fixed and mobile platforms to buildable facilities, readiness and upgrade UI. Keep combat abstract and in-game.
- [x] Show overlapping missile-defense coverage, available interceptors and replenishment, degraded protection when contested, and AI procurement. Check stacking limits, cost, fog of war and save compatibility.

## Verification and handoff
Run npm test and targeted browser scripts with CHROME=/usr/bin/chromium python tests/ui/<script>.py. Record pass/fail and limitations here. Push changes via GitHub, check PR verification and Cloudflare, then verify https://iron-meridian-2jw.pages.dev/ in an isolated campaign. A later session should resume the first unchecked item after confirming the branch and release status.

## PR #10 · 2026-12-17
- **Room controls** — The Situation Room wall opens the campaign map with a radar treatment. Use the compass to return. The footer Map button opens the normal view. Intelligence reports use campaign data. Operations keeps the search behind the city camera.
- **Lots and orders** — Open lots follow existing objectives in the bottom strip. Select a lot to preview the geographic anchor and show the matching build card. Enemy markers open the regular objective order and confirmation. Select a wing with Loitering Munitions to send one against a visible enemy force.
- **Formations** — Engineers bring infantry. Bridge, crane and ropeway teams bring engineers. Carriers bring a naval escort. Other units remain standalone, including heavy-lift aircraft, which use a separate movement domain. Attachments are one level deep and casualties are permanent. Old queues are honored as purchased.
- **Garrisons** — Forces → Post a formation uses the current campaign's alliances and military access. The planner offers host capitals. Map orders can use any permitted land province. Existing campaigns do not gain invented overseas units. Stationing costs $3M per unit per game day in addition to network supply. Losing the last agreement orders withdrawal. The existing repatriation fallback applies if no route is possible.
- **Strategic** — Operating silos and researched mobile platforms at munitions plants give 50 and 24 capacity per level respectively. These are game balance values. National defense research grants 12 interceptors per level. Resupply costs $50M and one steel each, up to one per level daily. Local air defense overlaps to 12 equivalents. Contested regions degrade protection. The panel updates immediately, while map shading uses the daily map cache.
- **Validation** — npm test (USA 60 days), Haiti 30 days, linked orders and v3 migration, local Pages/D1 registration and fresh-browser save reload passed. Targeted Chromium checks passed for air, missiles, nuclear command, engineer recruitment, residence, localcity, marching, atlas, border orders and watchfloor. This was a targeted run, not the entire browser suite. Test the published build with CHROME=/usr/bin/chromium python tests/ui/watchfloor.py https://iron-meridian-2jw.pages.dev/ in an isolated guest profile.

## Production handoff · 2026-12-17
PR #10 merged as e11bf0a. GitHub verification and the Cloudflare preview passed. All 17 changed game assets matched on the preview and https://iron-meridian-2jw.pages.dev/. The isolated guest test passed on both, including a garrison deployment, using desktop and touch controls. An additional production check recorded animated player routes and no foreign routes on both the globe and flat view, then confirmed Hold clears the order. Tested an original format 3 campaign with an engineer in production, completed that order at its original size, recruited a new supported team and reloaded the format 4 save. The local D1 account check used a mock model. Live account data was not touched.
