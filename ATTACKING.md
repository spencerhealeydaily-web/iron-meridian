# Attacking

**Iron Meridian · Shared implementation roadmap**

Select an army, choose a province, review one recommendation and authorize. The commander can take it from there. At any point the player can inspect the reasoning, intervene in a city or hand control back. The game should always explain what happened, what is still uncertain and what needs a decision.

**Desktop browsers only.** Design and test for mouse and keyboard at 1366 × 768 and 1920 × 1080. No phone layout or mobile playtest required. Preserve the regular campaign map when changing the Situation Room.

## Resume here

| Field | Handoff |
| --- | --- |
| Baseline | `3a152ba` on main and gameplay/city-fronts. See [The Finishing Touches](THE_FINISHING_TOUCHES.md). |
| First playable milestone | One assault from the map through city capture and an after-action report, including a mid-battle reload |
| Next for Chat A | Complete |
| Next for Chat B | Complete |
| Claimed work | None. All Attacking tasks released. |
| Verified implementation | 40 of 40 tasks · production verified |
| Production | [Play current build](https://iron-meridian-2jw.pages.dev/) · verified game revision `ee359ee` · [Regional view](docs/attacking/tactical.png) · [World view](docs/attacking/world.png) |

### Working together

1. Fetch both branches, read this table and the latest log entries, and preserve newer work. Claim an open ID by adding your chat name, branch, files and base revision to **Claimed work**. Push that small claim before editing shared files. If a push is rejected, fetch and reconcile.
2. Work on separate branches from the latest shared revision. A owns campaign rules, save compatibility and Node tests. B owns presentation, input and browser tests. Agree on AT-03 before integrating. Assign one editor to shared files such as `sim.js`, `ui.js` and `package.json` at a time.
3. Check off each ID as it passes. Include the checklist update with the implementation. Add evidence to the log, update your next task and release the claim. Leave partial tasks open with the precise failing case or remaining step. If existing code already meets a task, demonstrate it with a regression test.
4. Keep gameplay decisions on the campaign clock. Preserve older saves, fog of war, one entry point per province, existing diplomatic approvals and the Defense conference for strategic release. Routine orders and conversations must work without a microphone.
5. Run focused tests per task and the full suite before release. Record local, merged and live results separately. Keep [PROGRESS.md](PROGRESS.md) linked here.

See [field order behavior and save contract](ATTACK_ORDERS.md).

## 1. First playable assault

**Regression scenario for AT-01 and AT-02.** Use the same seeded US campaign, an infantry formation in Texas and an adjacent Mexican province. Test both peace and an existing war. No new art required.

- [x] **AT-01 · A** Trace selection through forecast, march, gate arrival, combat and transfer. Save a repeatable test fixture. Prove that opening or dismissing a preview consumes no resources, moves no troops and starts no war.
- [x] **AT-02 · B** Record the current laptop and large desktop flow. Identify duplicate prompts, hidden buttons and unexplained outcomes. Add a browser test for selecting a stack, choosing a target, cancelling and reopening without losing selection.
- [x] **AT-03 · A + B** Agree on one operation record and a separate player-visible forecast. Document IDs, participating formations, objective, authorization, commander, phase, deadlines, observations, costs and outcome. Test an older save and prevent duplicate orders after reload.
- [x] **AT-04 · A** Carry an Assault order through the existing movement and city systems. Revalidate the target, route, ownership and resources at authorization and arrival. Explain blocked orders and allow withdrawal.
- [x] **AT-05 · B** Show one recommended action, ETA range, readiness, supply risk, diplomatic impact and a plain-language reason. Offer Authorize, Modify, Gather Intel and Cancel. Keep friendly reinforcement and movement accessible. Require explicit confirmation for a new war.
- [x] **AT-06 · A + B** Follow a single operation from the office to the map and city, reload during combat, then show the result. Verify one charge, one final report and no early ownership change.

**Pass condition** — In an existing war, select a force, tap the target and authorize without opening a second planning screen. A player can explain who is in command, what is happening and how to stop it.

## 2. Operation choices and intelligence

After AT-03, A can build order rules while B tests previews with the agreed fixtures. Treat the names as proposed player-facing choices. Reuse equivalent existing orders.

- [x] **AT-07 · A** Distinguish Assault and Blitz through tempo, fuel use, fatigue and a visible reason to halt. Compare both on the same seed and on unsuitable terrain.
- [x] **AT-08 · A** Make Encircle depend on actual open supply routes. Make Siege depend on time, supplies, relief and civilian strain. Reopening a corridor must change the forecast and outcome. **Review branch:** simulation and cloud desktop verification passed.
- [x] **AT-09 · A** Give Raid a limited objective and automatic return. Prevent annexation by raid. Offer Occupy only where control permits it and explain the required garrison. **Review branch:** simulation and cloud desktop verification passed.
- [x] **AT-10 · B** Put all applicable choices under Modify. Show the trade-off, expected end state and unavailable reasons. Let the player revise or abandon a draft without committing.
- [x] **AT-11 · A** Derive defender estimates from observed reports, age and confidence. Preserve conflicting sources. Test that changing an unobserved enemy stack cannot reveal its strength through recommendations, route colors or ETA.
- [x] **AT-12 · B** Present estimated losses, duration, civilian risk and source age. Explain when an estimate is unavailable. Return from reconnaissance to the same draft and highlight what changed before approval.

## 3. Commanders and delegation

Depends on AT-06. A player managing several wars should only be interrupted by consequential decisions.

- [x] **AT-13 · A** Audit existing commanders. Connect experience, competence, aggression, specialization, loyalty and reputation to observable decisions. Persist appointments and give reasons for recommendations. **Review branch:** commander profile, appointment regression, full local simulation and cloud desktop verification passed.
- [x] **AT-14 · B** Provide Presidential, Operational and Tactical control. Show the active commander, objective and limits at every level. Preserve camera, selection and queued orders on handoff.
- [x] **AT-15 · A** Support delegated objectives with loss limits, reinforcement permissions and withdrawal conditions. Test a commander reaching a limit, losing contact and receiving a manual override.
- [x] **AT-16 · B** Route significant changes to the office or Situation Room. Offer questions about evidence, alternatives and delay. Show the default action and deadline. Deduplicate repeat calls.
- [x] **AT-17 · A + B** Run two simultaneous fronts. Take over one city, change an order and return it to the commander. Verify the other front continues independently and no stale order returns after reload.

## 4. Frontlines and combined operations

Depends on AT-04 and AT-11. The detailed world map and flat Situation Room map must agree on control and uncertainty.

- [x] **AT-18 · A** Track Approach, Outskirts, Urban combat and Occupation with phase-specific entry, interruption, retreat and completion rules. Let defenders delay the approach without creating a second provincial capture point.
- [x] **AT-19 · B** Draw observed frontlines, contested areas, supply links, reinforcement movement and selectable operation arrows. Keep square military symbols in the Situation Room. At world zoom show only essential status.
- [x] **AT-20 · A** Connect air support, interception, transport and base readiness to actual available assets, schedules, range and turnaround. Explain missed or cancelled support.
- [x] **AT-21 · A** Connect sea transport, escorts, blockade, port access and landing delays to the same operation. Handle a lost port or diverted fleet without teleporting units.
- [x] **AT-22 · B** Show support requests, arrival windows, remaining capacity, cost and confirmed results. Clearly distinguish launched, intercepted, missed, hit and unconfirmed reports.
- [x] **AT-23 · A + B** Exercise a failed support request and a successful joint operation. Verify resource deductions and losses against saved mission reports and ensure changing views never advances combat.

## 5. City battles and observation

Depends on AT-18. Keep the photographic city backgrounds and existing upgrade behavior. No decorative traffic or replacement building sprites.

- [x] **AT-24 · A** Preserve the gate and Capitol requirement within 7 of 13 areas held for six hours, or 9 for ten hours in a national capital. Test interruption, defender recapture, reinforcements and an uncontested entry.
- [x] **AT-25 · A** Map government, airfield, base, communications, power, hospital, depot and fortress effects onto existing districts where applicable. Document each effect and its reversal. Prevent double counting.
- [x] **AT-26 · B** Make each objective selectable with its owner, strategic effect, defenders if observed and control timer. Show exactly which condition prevents capture. Offer automatic assignments and manual redirection.
- [x] **AT-27 · A** Verify both sides respect buildings, narrow streets, roadblocks, traps, fortresses, bunkers and destroyed bridges. Test an infantry shortcut, an armored detour and a completely blocked route.
- [x] **AT-28 · B** Follow formations from a movable bird’s-eye camera. Link effects, smoke, damage and changes of control to recorded events. Offer night and thermal observation only with appropriate coverage and preserve reduced-motion and low-GPU modes.
- [x] **AT-29 · A + B** Watch a battle without input, then replay the same seed with manual intervention. Explain the outcome difference in the report. Verify damage, evacuation, wounded and service outages survive occupation and reload.

## 6. War goals, occupation and political consequences

AT-30 can start after the shared record is agreed. Integrate with AT-24 before testing settlements.

- [x] **AT-30 · A** Record war aims before declaration. Support territorial concessions, surrender, allied defense, liberation, independence, negotiated settlement and government change where eligible. Define success, failure and settlement conditions for each.
- [x] **AT-31 · A** Calculate willingness to negotiate from losses, economic strain, territory, public support, government stability and remaining goals. Allow peace without total conquest and disclose only credible diplomatic signals.
- [x] **AT-32 · A** Carry resistance, garrison costs, rebuilding, disrupted services and displacement into occupation. Test a stable handover, renewed unrest and withdrawal.
- [x] **AT-33 · B** Add a per-war Situation Room briefing with objectives, gains, losses, equipment, daily costs, public support, international reaction, commander advice and peace options. Link every active battle to its map and city.
- [x] **AT-34 · A + B** Connect major outcomes to cabinet advice, press questions, promises, elections and leadership reviews. Demonstrate a military victory followed by domestic loss of office where the campaign rules allow it.

## 7. Release and handoff

- [x] **AT-35 · A + B** Run the scenarios below, the full Node suite and affected browser flows. Compare a new save with a pre-roadmap save. Record regressions and retest each fix.
- [x] **AT-36 · Release owner** Merge without overwriting concurrent work. Record the tested revision and rollback point. After publication, verify changed assets against production and repeat the basic assault, cancellation, reload and result checks on both desktop sizes.

## 8. Tactical map redesign · priority desktop work

Start independently of AT-03. Open Situation Room → Tactical map. Keep the flat command view and square contacts. Review screenshots at world, theater and provincial zoom.

- [x] **AT-37 · A** Replace the bright outlines and screen grid with shaded terrain, geographic grid lines, restrained boundaries and legible labels. Show a usable fallback if relief is unavailable.
- [x] **AT-38 · A** Differentiate friendly, hostile, mixed and other visible contacts by shape detail and color. Give selected units clear emphasis, suppress collisions with objective markers and keep stack selection and fog of war intact.
- [x] **AT-39 · A** Replace unrelated campaign chrome with a compact tactical header, map legend, cursor position and layer controls. Keep orders, installations, the room exit and the original camera accessible.
- [x] **AT-40 · A** Verify mouse selection, layer changes, wheel zoom, panning, keyboard exit and regular-map restoration at both desktop resolutions. Review world and busy regional views for clutter.

### Minimum playtests

| Scenario | Evidence required |
| --- | --- |
| Peaceful border | Cancelled preview leaves diplomacy, stockpiles and formation position unchanged |
| Active war | One authorization starts an assault and the player can always find its status |
| Weak intelligence | Unknown defenders stay hidden until a report arrives |
| Interrupted capture | Lost required area resets the timer and the UI explains why |
| Two fronts | Delegation survives manual intervention, room changes and save reload |
| Overseas operation | A lost port or unavailable aircraft causes an explained delay or cancellation |
| Political aftermath | A settlement ends fighting and the office records its consequences |
| Accessibility | Mouse, keyboard, captions, reduced motion, missing imagery and disabled WebGL retain usable orders |

### Starting code and checks

| Area | Existing entry points |
| --- | --- |
| Orders and movement | [fieldOrders.js](game/js/fieldOrders.js), [march.js](game/js/march.js), [ops.js](game/js/ops.js), [sim.js](game/js/sim.js) |
| Command and campaign | [command.js](game/js/command.js), [posture.js](game/js/posture.js), [presidency.js](game/js/presidency.js), [stateBusiness.js](game/js/stateBusiness.js) |
| City control and camera | [territory.js](game/js/territory.js), [strongpoints.js](game/js/strongpoints.js), [streets.js](game/js/streets.js), [cityCamera.js](game/js/cityCamera.js) |
| Support and outcomes | [airwar.js](game/js/airwar.js), [airbridge.js](game/js/airbridge.js), [serviceRecords.js](game/js/serviceRecords.js), [peace.js](game/js/peace.js) |
| Player controls | [ui.js](game/js/ui.js), [residence.js](game/js/residence.js), [localcity.js](game/js/localcity.js) |

Run from the repository root. Browser flows require Playwright and Chromium.

```sh
node tests/fieldOrders.test.mjs
node tests/march.test.mjs
node tests/operations.test.mjs
node tests/territory.test.mjs
python3 tests/ui/plans.py
python3 tests/ui/border_orders.py
python3 tests/ui/cityfronts.py
npm test
```

## Handoff log

| Revision | IDs and owner | Files and evidence | Next step |
| --- | --- | --- | --- |
| 3a152ba baseline | Planning | Shared checklist created. Gameplay has not been changed by this handoff. | A can claim AT-01 and B can claim AT-02 |
| 4a3af9b | Chat A · 01,37,38,39,40 | attackFixture.mjs and attacking.test.mjs passed peaceful and wartime previews, gate combat and saved occupation. tactical.py passed both desktop sizes, selection, mouse wheel, drag, layers, Escape and camera restoration. Reviewed regional and world screenshots. Map changes in strategicmap.js, tacticalDesk.js, residence.js, atlas.js, operationsMap.js, map.js and residence.css. | AT-03 through AT-06 |
| c092799 | Chat A · 03,04,05,06,11,24 | See ATTACK_ORDERS.md. attacking.test.mjs verified saved control, gate combat, explicit authorization, hidden contacts, single outcome, duplicates and peace. Browser assault.py verified intel, withdrawal and reload to city. border_orders.py and plans.py passed. cityfronts.test.mjs covers timed capture and recapture. | AT-02, AT-12, AT-27 |
| 3a68e0c | Chat A · 02,07,12,27 | desktopOrders.py passed stack and cancellation at both sizes. assault.py verified the revised intel return. blitz.test.mjs compared speed, oil, fatigue and unsuitable ground. attacking.test.mjs added closed crossings for both sides. Existing street, strongpoint and city tests cover barriers and clearance. Risk bands are qualitative and timing separates arrival and hold from uncertain fighting. | AT-08 · Encirclement and siege |
| 1783b82 | Chat A · 10,26 | Modify order lists the six current order types with unavailable reasons. desktopOrders.py verified revision and cancellation at both sizes. deployment.js and assault.py cover ownership and control roles at all 13 objectives, manual orders and Auto. tactical.py and cityfronts.py cover selection and camera return. | AT-08 · Encirclement and siege |
| 1783b82 | Desktop release verification | Full npm test passed. All 14 changed game files matched production. Chromium passed tactical.py, desktopOrders.py and assault.py on the public site. The map and order checks ran at 1366 × 768 and 1920 × 1080. Added a regression check for selecting an occupied objective. See [order behavior and save format](ATTACK_ORDERS.md). | 23 open. A can start AT-08 and B can start AT-14. Add future orders under Modify. |

| gameplay/roadmap-completion | ChatGPT · AT-08 partial | Encircle and Siege connected to supply graph, existing gate control and saved operations; focused containment tests pass. Extended desktop test could not launch because Chromium is missing. No merge or live publication. | Verify desktop and reconcile with gameplay/attacking; then AT-09. |

| gameplay/roadmap-completion | ChatGPT · AT-09 partial | `raid.test.mjs` verifies limited patrol, return via regular movement, no annexation, blocked return and relief, saved operation, one mission report, Occupy control/supply restrictions. Added desktop choices; Chromium missing in cloud. | Verify desktop for AT-08/09 and reconcile; then AT-13. |

| cf8fa2c | ChatGPT · AT-08/09 verified | [Verify game](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52002321026) and [Desktop order verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52002321280) both succeeded. USA suite passed; Haiti has two identical pre-existing failures on main and review branch (morale/output). No merge or publication yet. | AT-13 |

| gameplay/roadmap-completion | ChatGPT · AT-13 partial | `commanders.test.mjs` passes pure profile, trait-based ranking, legacy general, manual appointment, saved appointment, mission reputation and single credit. Desktop drill adds multi-formation appointment and draft recall. | Verify cloud CI, then delegated limits (AT-15) and control handoff (AT-14). |

| 4cda868 | ChatGPT · AT-13 verified | Full local npm test and [cloud desktop order/assault verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52019111367) passed, including manual appointment and draft recall. No main merge/live publication. | AT-15; AT-14 remains open. |

| gameplay/roadmap-completion | ChatGPT · AT-14–17 implementation | Saved control levels, limits, reinforcement permissions, significant-change decisions, deadlines, manual override and independent two-front handoff. Focused operationControl.test.mjs passes; local Chromium wrapper lacks its executable, desktop CI needed for AT-14/16/17. AT-15 locally verified. No main merge/live publication. | Verify desktop, then AT-18. |

| gameplay/roadmap-completion | ChatGPT · AT-18 verified locally | Approach, Outskirts, Urban combat, Occupation and Withdrawal reflect one authoritative front and single hold timer. Defended entry delay, phase transition, interrupted occupation and non-teleporting retreat regression passed. Previous [full cloud simulation](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52033523312) passed. Desktop workflow failed at local commander assertion; updated test to select the assigned formation, retest pending. | AT-20, AT-14/16/17 desktop retest. |

| cb3e91e | ChatGPT · AT-14–18 verified | [Desktop order verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52034133307) passed all three browser suites after correcting the restored-campaign test to use the new state and map context. [Verify game](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52033861295) passed the full simulation suite including phases and two-front handoff. No main merge or live publication. | AT-19, AT-20. |

| gameplay/roadmap-completion | ChatGPT · AT-19–23 candidate | Authorized operation overlays and selectable markers; saved support requests use real wings, runway readiness, airlift capacity, escort fleets, loading/landing, actual fuel, safe diversion and mission reports. Focused operationSupport.test.mjs passes for quote purity, failed/missed/intercepted sorties, cost, cooldown, airlift delivery, sea escort and lost port. AT-20/21 locally verified; AT-19/22/23 pending cloud desktop test. No Citizens changes, main merge or live publication. | Verify desktop and then AT-25. |

| f351b3b | ChatGPT · AT-19–23 verified | [Desktop order verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52038986734) passed all three suites, including selecting operation arrows, requesting and cancelling actual support on the paused clock, save/reload and city handoff. Full local npm test passed; focused support regression passed again after final validation changes. [Cloud simulation](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52038986735) queued separately. | AT-25, AT-28. |

| 993fffd | ChatGPT · AT-25/28 verified | [Cloud simulation](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52052798987) and [desktop verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52052799100) passed after explicit sensor fixture correction. `services.test.mjs` checks facility control, single command penalty, power, airbase, interrupted gate, recapture and non-stacking fortress/fort protection. `battleObservation.test.mjs` checks sight, coverage, logged smoke and control events, reload and read-only observation. Desktop checks at 1366×768 and 1920×1080 verify mode gating, sensor loss fallback and camera follow/reset. USA 60 days passed; Haiti still exhibits the prior two morale/output fixture failures (separate correction under test). No main merge, Citizens work or production publication. | AT-29/30. |

| 7374a22 | ChatGPT · explicit Haiti verification | Reproduced the baseline morale/output fixture failures before correcting the fixture (fresh intact country, same initial morale, real daily updates and separate fallout assertion; original campaign stress test remains unchanged). [Cloud simulation](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52053182873) and [desktop](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52053182874) passed with explicit 60-day USA and 30-day Haiti verification. No gameplay change in this fixture correction. | AT-29. |

| f5bba14 | ChatGPT · AT-29 verified | `battleReplay.test.mjs` runs matching seeded automatic (66 hours) and manual-intervention (83 hours) campaigns to actual reported outcomes, with reload at first contact and saved action/control chronology, tactical time and civilian service/recovery observations. `recovery.test.mjs` verifies damaged services, evacuation and wounded persist after occupation and reload. Desktop `assault.py` checks saved manual-action/control records. [Cloud simulation](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52053472807) and [desktop](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52053472845) both passed. 33/40 verified on review branch; no merge or publication. | AT-30; AT-33 may be prepared in parallel after agreeing shared war records. |

### War and occupation verification · 321d7cf

AT-30 through AT-34 passed local checks on gameplay/occupation-briefings. Diplomatic declarations offer eligible goals. Other declaration paths receive a default settlement or defense objective. Outcome is recorded at peace or elimination. The Situation Room reports observed battle losses and estimated deployed upkeep, with shared engagements included for each opponent. Full results and limits are in PROGRESS.md. The attacking branch was an ancestor of the integration revision. No separate war-aims branch was present at integration.

### AT-35 and AT-36 · 2026-12-28

GitHub simulation and desktop runs passed for a3a18e6. The public ee359ee build matched all 66 changed game files. Guest campaigns at both desktop resolutions passed the Texas cancellation, assault, reload and single report checks. See [release evidence](PROGRESS.md) and [1366](docs/attacking/release-ee359ee/war-brief-1366.png) and [1920](docs/attacking/release-ee359ee/war-brief-1920.png) captures.
