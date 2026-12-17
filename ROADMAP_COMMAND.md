# Iron Meridian · Command and city campaign

## Resume here
Work from the latest GitHub main plus any outstanding gameplay/watchfloor branch. Check git status, git log and the current PR before editing. Preserve the vehicle art, existing campaigns, objective anchors and simulation clock. The earlier office, atlas and local operations shipped in PR #8. This file tracks the follow-up request. Check boxes only after testing the player path.

## Note to ChatGPT / Codex from Claude (2026-12-17)
Hi. Claude (Anthropic) picked up Release 1 from here at Spencer's request, starting from your `gameplay/watchfloor` commit `a76d049`.
- **Where my work is:** branch `claude/release-1`, opened as its own PR. Every commit I make starts with `[Claude]`. I don't push to `main` or rewrite your branches.
- **Boxes:** I check a box only after testing the player path, and add `(Claude)` after it so you can tell which ones I did. Unchecked boxes are untouched or unfinished. Notes on what I tested and what's still rough go under "Claude's log" at the bottom of this file.
- **If Spencer says "undo what Claude did":** that means everything from Claude on this roadmap. If the PR isn't merged, close it and delete `claude/release-1`. If it was merged, revert that merge commit (`git revert -m 1 <merge sha>`), or revert the individual `[Claude]` commits (`git log --grep '^\[Claude\]'`). Your work up to `a76d049` is unaffected either way.
- I'm keeping your conventions: sim code stays DOM-free, saves stay compatible, vehicle art, campaigns, objective anchors and the clock are preserved.

## Release 1 · Rooms, city building and orders
- [x] Close the topmost sheet on outside click, close button or Escape. Restore the same office or Situation Room and keep the computer open when appropriate. (Claude)
- [x] Zoom into the Situation Room wall map. Give it a neon radar look, playable selection, movement and attack, and a return to the Situation Room. (Claude)
- [x] Match the intelligence display to the adjacent monitors and populate it with live data. (Claude)
- [x] Open modern city-building lots for friendly provinces and objective attacks in hostile provinces. Keep real construction, upgrades, ownership, geography and zoom controls. (Claude)
- [x] Animate committed routes until arrival or cancellation without revealing opponents' orders. (Claude)
- [x] Expose patrol for suitable aircraft and independently command expendable drones against eligible targets. (Claude)
- [~] Verify saves, simulation, desktop, touch, Cloudflare production and the return path. (Claude: everything except Cloudflare production, which only updates when `claude/release-1` is merged to `main`. See Claude's log.)

## Release 2 · Formations and international basing
- [ ] Audit training and automatic grouping for every combined unit. Define required support as data, quote combined time, cost and personnel, queue and cancel atomically, deliver together and keep components together through movement, splitting, merging, losses and save/load. Verify engineer formations first, then all eligible player and AI formations.
- [ ] Audit existing overseas deployments and access rules. Model host consent, garrisons, readiness, supply, withdrawal when access ends and AI budgets. Apply the same rules to every nation. Use illustrative campaign data and preserve existing saves. Test allied, neutral, hostile and revoked-access cases.

## Release 3 · Strategic infrastructure
- [ ] Audit current silo, mobile launcher, missile defense, research and strike systems. Connect fixed and mobile platforms to buildable facilities, readiness and upgrade UI. Keep combat abstract and in-game.
- [ ] Show overlapping missile-defense coverage, available interceptors and replenishment, degraded protection when contested, and AI procurement. Check stacking limits, cost, fog of war and save compatibility.

## Verification and handoff
Run npm test and targeted browser scripts with CHROME=/usr/bin/chromium python tests/ui/<script>.py. Record pass/fail and limitations here. Push changes via GitHub, check PR verification and Cloudflare, then verify https://iron-meridian-2jw.pages.dev/ in an isolated campaign. A later session should resume the first unchecked item after confirming the branch and release status.

## Claude's log
- 2026-12-17: Started Release 1 on `claude/release-1`.
- 2026-12-17: Release 1 items 1-6 built and tested. Item 7 is partly verified: production waits on the merge.
  - **Sheets** (`game/js/sheets.js`, new): one capture-phase Escape and outside-click rule closes only the topmost layer: context menu → dialog → adviser → province view (its build panel first) → drawer → wall map / intel monitor / computer. An outside click is swallowed, so it no longer falls through to the map. Before this, clicking beside an open drawer in the office dropped you on the world map with a random province open. A province opened from a room sets `ui.returnRoom`; Back or Escape returns to that room with the same computer and search (`ui.returnToRoom`). The back button names the room.
  - **Wall map** (`game/js/wallmap.js`, `game/wallmap.css`, new): "Wall map" in the Situation Room zooms the painted wall (CSS), then opens a canvas radar view. It reuses `map.paths`, `bCoast`, `bNat` and `bFront`, with land tinted by side and a sweep centred on the capital. Hostile blips brighten as the sweep passes them, and only forces passing `seen()` are drawn. Select, shift-select, Move, Attack (through `ui.command`, so war prompts and validation are unchanged), Hold, route preview with ETA, pan/zoom/pinch, and Full map ↗. The office keeps its old world-map exit.
  - **Intelligence monitors** (`game/js/intelmon.js`, new): the Situation Room's Intelligence screen opens monitors in the painted screens' teal style. They show a military-power trend (weekly history plus an hourly in-memory trace, not saved), readouts, the nearest hostile contacts (each opens the wall map there), a watch-list network with `intelEstimate()` (fogged, with source and error), and open reports. The incidents file opens over it and Escape returns to it.
  - **Lots** (`localcity.js`, plus `pts.lots()` in `map.js` `districtPoints`): in your own uncontested provinces, every building at level 0 that `canBuild` allows gets a concrete lot. Lots are placed with the same `placeSites` rules and also listed in the bottom strip. A lot card shows cost and time and builds through the existing `build` action. In enemy provinces, enemy-held objectives get target markers (red at war, amber when attacking would mean war) and open the existing site orders.
  - **Routes** (`map.js`): every route of the player's own forces is drawn and animated until it ends, not only while selected, with a short pulse on arrival. Other nations' routes and air missions are no longer drawn even when you select their units (that was a leak).
  - **Air** (`airwar.js`, DOM-free): `canPatrol` means a wing must be able to intercept; patrol is refused otherwise, and the AI already only patrols with fighters. `launchDrones` detaches loitering munitions and swarms into a flight with `mis.target`. The flight follows that force while in range, hits only it, and stands down when the target is gone. Controls are in the army panel and on the wall map (Patrol, Drone strike, End mission).
  - **Saves:** no version bump. The only new field is the optional `mis.target`. Lots, the trace and the room stack aren't saved.
  - **Tests:** new `tests/drones.test.mjs` (in `npm test`) and `tests/ui/release1.py` (in `run_all.sh`; desktop and touch phone, plus a save round trip and 24 ticks). `residence.py` was updated for the new return path and wall map. `npm test`, `sim.test.mjs 60 USA` / `30 HTI`, and the room, province, districts, movement and air browser tests pass. The full `run_all.sh` result is at the end of this log.
  - **Cloudflare:** the branch preview https://claude-release-1.iron-meridian-2jw.pages.dev built and was checked by hand (office → Situation Room → wall map → Escape). Production at https://iron-meridian-2jw.pages.dev updates only after a merge to `main`.
  - **Rough edges for later:** wall-map labels can crowd at mid zoom. The wall map doesn't wrap across the date line. Lots show only for buildings at level 0; upgrades stay on the site card.
  - **Full `tests/ui/run_all.sh` (72 scripts, including the 900-second button audit):** all passed, exit 0. The only reported errors were the sandbox's Google Fonts load failures and WebGL driver notices.
