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
- [ ] Close the topmost sheet on outside click, close button or Escape. Restore the same office or Situation Room and keep the computer open when appropriate.
- [ ] Zoom into the Situation Room wall map. Give it a neon radar look, playable selection, movement and attack, and a return to the Situation Room.
- [ ] Match the intelligence display to the adjacent monitors and populate it with live data.
- [ ] Open modern city-building lots for friendly provinces and objective attacks in hostile provinces. Keep real construction, upgrades, ownership, geography and zoom controls.
- [ ] Animate committed routes until arrival or cancellation without revealing opponents' orders.
- [ ] Expose patrol for suitable aircraft and independently command expendable drones against eligible targets.
- [ ] Verify saves, simulation, desktop, touch, Cloudflare production and the return path.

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
