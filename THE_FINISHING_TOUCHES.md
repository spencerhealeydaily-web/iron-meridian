# The Finishing Touches

**Iron Meridian · Development roadmap and handoff**

The player should be able to take a call in the executive office, question an intelligence report, walk into the Situation Room, issue one clear order and see the consequences unfold over the rest of the presidency.

## Resume here

| Field | Current handoff |
| --- | --- |
| Next task | 69 of 69 checked. Public build verified. Collect campaign feedback. |
| In progress | None |
| Last verified production revision | [cdb45c7](https://github.com/spencerhealeydaily-web/iron-meridian/commit/cdb45c7) on main and gameplay/city-fronts |
| Last work | business.py passed reduced motion, ambient captions, desktop, 390px touch, missing Beijing office, and missing Texas survey with WebGL disabled. Fallback controls support keyboard inspection. Low-end hardware was simulated. |
| Known blockers | None recorded |
| Production | [Play Iron Meridian](https://iron-meridian-2jw.pages.dev/) |

**Starting point.** Open Daily brief → State business → Convene cabinet. This enables political reviews and state visits for the current save. Choose a promise, hold a press conference and schedule a summit. In the office, look outside and select Capital. See [capital coverage](CAPITAL_SCENES.md) for the complete survey registry.

## How to leave this ready for another chat

1. Fetch the latest GitHub branches, check for uncommitted work and read this table and the handoff log. Continue the in-progress item first. Respect newer player feedback.
2. Keep the FT identifiers stable. Use `[ ]` for open work and `[x]` for tested behavior. Put partial work, blockers and the exact next step in the table. Split a task if only part is done.
3. **Check off each item as soon as it passes.** Include the checklist change with the implementation. Append a log entry with the FT identifier, affected files, test result and any remaining limitation. Update the next task before switching tasks or stopping.
4. Run the relevant Node tests and the affected browser flow. Test old saves for persistent changes, and desktop and touch controls for UI changes. Run `npm test` before a release. Record deployment separately after checking the public site.
5. Push the handoff to GitHub so another chat can read it. Preserve concurrent changes. Keep [PROGRESS.md](PROGRESS.md) linked to this file.

Keep campaign rules independent of the DOM. Use the campaign clock for events. Preserve existing saves, original aerial views and player control over consequential decisions. Keep voice optional for routine business and preserve the existing Defense conference for strategic release.

## 1. Living presidency and conversations · Critical

- [x] **FT-1.1** Save separate commander and leader conversations, including follow-ups and unsigned offer revisions.
- [x] **FT-1.2** Require cabinet review for selected decisions and apply refusal, timeout and delayed public reactions.
- [x] **FT-1.3** Run the morning adviser meeting described above once per game day. Support questions, postponement and a readable transcript.
- [x] **FT-1.4** Have commanders request a meeting when a front deteriorates. Show the evidence, recommendation and deadline. Suppress duplicate calls about the same event.
- [x] **FT-1.5** Let foreign leaders initiate unexpected calls. Give answering, declining and returning a missed call distinct diplomatic outcomes.
- [x] **FT-1.6** Interrupt routine business for emergencies, then restore the exact room, selection and unfinished work.
- [x] **FT-1.7** Give advisers distinct priorities, ambitions and disagreements. Track promises and trust across terms and saves.
- [x] **FT-1.8** Let cabinet members dissent or resign after serious disputes. Make vacancies and replacements affect policy.

**Playtest** — Ignore a warning, hear the commander refer to it later, then reload and confirm the same history and consequences.

## 2. Simpler military controls · Critical

- [x] **FT-2.1** Select a formation and destination to see Attack, Defend, Reinforce, Occupy and Withdraw. Explain unavailable actions.
- [x] **FT-2.2** Preview route, arrival, supply risk and diplomatic consequences in one panel. Confirm war declarations separately.
- [x] **FT-2.3** Let generals handle routing and local objectives by default. Allow manual overrides, cancellation and return to automatic command.
- [x] **FT-2.4** Connect ammunition, fatigue, encirclement, weather, damaged infrastructure and morale to order estimates and explanations.
- [x] **FT-2.5** Keep the selected formation and destination when switching between the office, map and city on desktop and phone.

**Playtest** — Reinforce a threatened city, change the destination mid-march and withdraw without losing the formation or issuing duplicate orders.

## 3. City warfare · Critical

- [x] **FT-3.1** Tie upgrades to existing rooftops in all 29 regional scenes. Keep the aerial image fixed through five levels and remove moving city traffic.
- [x] **FT-3.2** Require gate and Capitol control within 7 of 13 areas for six hours, or 9 for ten hours in a national capital. Reset consolidation when interrupted.
- [x] **FT-3.3** Resolve bunkers, fortresses, roadblocks, traps, engineer clearing and local control changes.
- [x] **FT-3.4** Trace remaining building footprints and narrow streets. Verify infantry shortcuts, vehicle clearance and rerouting around destroyed bridges.
- [x] **FT-3.5** Show damage, smoke, night fighting and blackouts linked to battle events. Keep normal upgrades visually unchanged and avoid building sprites.
- [x] **FT-3.6** Model evacuation routes, civilian displacement, hospital capacity and overflow during sieges.
- [x] **FT-3.7** Carry damage into occupation. Let reconstruction restore services, roads and production over time.
- [x] **FT-3.8** Open a live battle camera from the Situation Room. Follow a formation, inspect district transfers and return to the previous view.

**Playtest** — Watch a gate assault, interrupt a capture, save during a blackout and finish rebuilding after occupation.

## 4. Intelligence and uncertainty · Very high

- [x] **FT-4.1** Deliver delayed reconnaissance estimates with partial coverage, hidden submerged contacts, 12-hour staleness and 48-hour expiry.
- [x] **FT-4.2** Show source, observation time, confidence and uncertainty for each estimate. Explain why confidence changed.
- [x] **FT-4.3** Keep contradictory agency reports side by side. Let players request corroboration and compare them with later evidence.
- [x] **FT-4.4** Age satellite observations independently of the map background. Show last-known positions and allow undetected movement.
- [x] **FT-4.5** Add double agents, compromised sources and deliberate misinformation. Give players discoverable clues and a way to investigate.
- [x] **FT-4.6** Let advisers make plausible mistakes and revisit their assessments after events reveal the truth.

**Playtest** — Move an unseen enemy after a report. Check the map, adviser dialogue and tooltips for accidental disclosure of the new position.

## 5. Global consequences and diplomacy · Very high

- [x] **FT-5.1** Give major decisions a saved history linking the original choice, warnings, later events and outcomes.
- [x] **FT-5.2** Trigger relevant allied calls and market reactions within hours of an invasion, based on treaties and economic exposure.
- [x] **FT-5.3** Connect international condemnation, emergency UN sessions, votes and sanctions to evidence and diplomatic support.
- [x] **FT-5.4** Let protests, investigations and casualty reports change public approval and demands for peace over subsequent days.
- [x] **FT-5.5** Accumulate occupation costs, displacement and diplomatic strain over weeks. Let negotiations and withdrawal change the outcome.

**Playtest** — Compare two runs from the same save. Check reactions after one hour, six hours and days 1, 3, 5, 10 and 30. Actual events depend on campaign conditions.

## 6. Logistics and readiness · High

- [x] **FT-6.1** Request domestic facilities and sponsor foreign air bases with access checks, host review and payment on approval.
- [x] **FT-6.2** Move formations by air with runway, fuel, access and diversion checks.
- [x] **FT-6.3** Track ship launch capacity, cooldowns, blockaded port service and carrier cover. Record missile origins and outcomes.
- [x] **FT-6.4** Give overseas bases recurring budgets, staffing, local supply and consequences for underfunding or loss of access.
- [x] **FT-6.5** Track transport aircraft availability, sortie readiness, maintenance queues and recovery time across missions.
- [x] **FT-6.6** Extend naval deployments with replenishment, escorts, carrier air groups and return-to-port planning.
- [x] **FT-6.7** Assign regional commanders responsibilities and limits. Escalate shortages and conflicting orders to the player.
- [x] **FT-6.8** Connect procurement contracts to industrial capacity, delivery schedules, wartime production and replacement losses.
- [x] **FT-6.9** Consolidate mission reports with objectives, observed results, losses, costs, confidence and readiness for the next mission.

**Playtest** — Lose access to a forward base during an airlift, interrupt a fleet reload and verify that inventories reconcile after saving.

## 7. Country-specific environments · High

- [x] **FT-7.1** Audit existing regional offices and expand country-specific interiors, government buildings, window views and local architecture.
- [x] **FT-7.2** Make leadership structures, government systems and available advisers change the decision process.
- [x] **FT-7.3** Give military doctrines and economic dependencies visible effects on strategy, procurement and vulnerability to shocks.
- [x] **FT-7.4** Tie domestic challenges, historical rivalries and national holidays to the campaign calendar and current relations.
- [x] **FT-7.5** Track bespoke national capital scenes by country. Validate rooftop alignment and navigation for each. Keep regional fallbacks until each replacement passes.

**Playtest** — Compare the opening week in the US, China and a smaller country. Record differences in rooms, authority, advice, risks and available actions.

## 8. Domestic politics and elections · High

- [x] **FT-8.1** Support opt-in political campaigns, caucus votes, hearings and constitutional transitions.
- [x] **FT-8.2** Add televised debates, campaign promises and election consequences tied to the incumbent’s record.
- [x] **FT-8.3** Connect legislative opposition, cabinet divisions and coalition support to budgets and wartime authority.
- [x] **FT-8.4** Link investigative reporting, intelligence leaks and scandals to evidence, public trust and corruption investigations.
- [x] **FT-8.5** Provide institution-appropriate impeachment, removal, succession and recovery paths.
- [x] **FT-8.6** Model military loyalty and public demands for peace. Allow victory abroad to coincide with losing office at home.

**Playtest** — Follow one disputed decision through a hearing, press coverage and the next election or constitutional transition.

## 9. Situation Room · High

Each station should open the relevant live information, accept its intended orders and return to the room with context intact. Audit existing interactions first.

- [x] **FT-9.1** Central table — global operations on a flat neon map with simple military symbols.
- [x] **FT-9.2** Intelligence screen — classified assessments, confidence and conflicting reports.
- [x] **FT-9.3** Satellite terminal — imagery dates, reconnaissance requests and pending reports.
- [x] **FT-9.4** Communications desk — incoming calls, scheduled meetings and commander or leader histories.
- [x] **FT-9.5** Strategic command — readiness, Defense conference, release validation and outcome history.
- [x] **FT-9.6** Logistics terminal — supply gaps, transport assignments and base budgets.
- [x] **FT-9.7** Video wall — live battle feeds and international news with direct navigation to the event.
- [x] **FT-9.8** Change staffing, lighting, screens and alarms during emergencies. Clear them on resolution.
- [x] **FT-9.9** Audit doors, wall occlusion, overlapping controls, keyboard access and touch targets. Keep routine administrative tools off the combat map.

**Playtest** — Visit every station from both rooms. Trigger an emergency, dismiss it and ensure no click passes through a wall or modal.

## 10. Cinematic immersion and polish · High

- [x] **FT-10.1** Match daylight, weather and rain on office windows to location and game time.
- [x] **FT-10.2** Mix ambient office sounds, distant traffic and incoming phone calls. Provide volume, mute and visual equivalents.
- [x] **FT-10.3** Have staff enter and leave for scheduled meetings, emergencies and shift changes.
- [x] **FT-10.4** Connect motorcades and head-of-state aircraft, including Air Force One for the US, to travel time and destination.
- [x] **FT-10.5** Stage international summits with agendas, bilateral meetings, agreements and follow-up commitments.
- [x] **FT-10.6** Hold press conferences and publish breaking news reflecting the player’s decisions and public knowledge.
- [x] **FT-10.7** Move leadership into a secure bunker during severe emergencies and restore normal operations when safe.
- [x] **FT-10.8** Test reduced motion, captions, low-performance devices, touch layouts and missing media across the full experience.

**Final playtest** — Receive a call in the office, question a disputed report, consult a foreign leader, issue an order, watch its outcome and face the political response. Save and resume between each stage.

## Handoff log

| Revision | Work | Evidence | Next |
| --- | --- | --- | --- |
| 1721082 | Baseline audit for FT-1.1–1.2, FT-3.1–3.3, FT-4.1, FT-6.1–6.3 and FT-8.1 | Ten Node suites passed. Earlier Chromium checks covered all 29 scenes, fixed upgrades, fleet orders and defenses. | FT-1.3 |
| 9956e03 | FT-1.3 · [Morning meeting](game/js/morning.js), ui.js, conference.js, residence.js and command.css. A dated snapshot and seven earlier attended meetings are saved. Follow-ups use local rules. | tests/morning.test.mjs added to package.json. Legacy save, domestic front and reload passed. Chromium tests/ui/morning.py passed on desktop and touch, including rollover. tests/ui/conference.py and the full `npm test` suite passed. | FT-1.4 |
| Presidency | FT-1.3–1.6 and FT-1.8 · presidency.js, briefingRoom.js, residence.js and existing government.js | Node save, escalation, callbacks, vacancies and replacement passed. Chromium tested follow-ups, deferral, call outcomes and mobile emergency return. | FT-1.7 |
| Cabinet | FT-1.7 · presidency.js and briefingRoom.js | Saved 72-hour commitments, loyalty outcomes, one promise at a time and visible dissent tested in Node and Chromium. | FT-2.1 |
| Field orders | FT-2.1–2.5 · fieldOrders.js, sim.js, ui.js, unitbar.js, residence.js | Node fieldOrders and march, Chromium border_orders, conference and plans passed. Drafts last within the current campaign session. | FT-3.4 |
| 2eba554 | FT-1–2 | npm test passed. All 12 changed game files matched production. | FT-3.4 |
| Civil defense | FT-3.5–3.7 · recovery.js, reliefPanel.js, sim.js, boroughView.js | recovery.test and desktop/touch relief passed. Evacuations count residents sheltered via safe neighboring provinces within the home census. | FT-3.8 |
| Battle camera | FT-3.8 · residence.js, cityCamera.js, deployment.js | npm test passed. Chromium follow and relief passed on desktop and phone. Operations table returns to previous search. | FT-3.4 |
| 0a50f30 | FT-3.5–3.8 | 18 changed game files matched production. Live Chromium follow and relief passed at both sizes. | FT-4.2 |
| Intelligence | FT-4.2–4.4 · recon.js, spy.js, corroboration.js, sim.js, ui.js | intelFiles, combined and desktop/touch evidence passed. Standard satellite observations persist between passes and across reload. Advanced orbital network and deep agent penetration retain their separate live visibility rules. | FT-4.5 |
| Source reviews | FT-4.5–4.6 · sources.js, recon.js, corroboration.js, ui.js | Node intelFiles and desktop/touch evidence passed. Investigations clear or remove a named source. Directors revisit contact predictions after new direct observations. | FT-5.1 |
| 5e09345 | FT-4.2–4.6 | npm test passed. All 22 changed files and desktop and touch evidence matched on production. | FT-5.1 |
| Decision history | FT-5.1–5.2 · decisions.js, presidency.js, ui.js, cards.js, sim.js | decisions, cabinet and presidency passed. Tested advisory calls and market effects at 1 h and 6 h and peace across saves, Chromium decisions and presidency passed. | FT-5.3 |
| Consequences | FT-5.3–5.5 · un.js, decisions.js, intervene.js, sim.js, ui.js | Node and Chromium decisions passed for emergency evidence, votes, vetoes, public pressure and negotiated occupation relief. Weekly accounts apply to occupation authorities under Interventions. | FT-6.4 |
| Logistics | FT-6.4–6.5 · airbridge.js, sim.js, ui.js | Node logistics, operations and Chromium logistics and operations passed. Support staff are drawn from deployed personnel. Maintenance duration accounts for waves, distance and diversion. | FT-6.6 |
| Naval service | FT-6.6 · fleetDuty.js, naval.js, missiles.js, sim.js and ui.js | fleetReturn, Chromium fleet and combined passed. Merge surface ships with carriers for escort protection. Secure port replenishment uses oil and leaves missile service timers intact. | FT-6.7 |
| 96ff136 | FT-5.1–5.5 and FT-6.4–6.6 | 31 changed files matched production. Live decisions, logistics, fleet tests passed. | FT-6.7 |
| Stations | FT-9.1–9.9 · residence.js, ui.js, briefingRoom.js, residence.css | Chromium stations, conference, evidence and residence passed. Room controls checked across 14 countries. Emergency staff are represented by a duty roster. The terrain date belongs to archival imagery. npm test passed after isolating designated convoy interception and giving the scandal test a known approval baseline. | FT-3.4 |
| Regional defense | FT-6.7 · regions.js, territory.js, presidency.js and ui.js | Node regions and Chromium regional passed. Use Army details to appoint a commander for one province. Explicit local orders win and trigger a conflict report. | FT-6.8 |
| acd240a | FT-6.8,6.9 | Procurement and mission records passed the full Node suite and desktop and touch contracts tests. | FT-3.4 |
| df7d3d0 | FT-10.1,10.2,10.3,10.7 | Local solar weather, synthesized office ambience, staff arrivals and emergency shelter. Residence and six-station browser checks passed. | FT-3.4 |
| 853dea1 | FT-7.2,7.3,7.4,8.2,8.3,8.4,8.5,8.6,10.4,10.5,10.6 | State business from Daily brief or Directory. Opt in per save. Council, leadership, press, summit, save and touch tests passed. 21 national observances plus New Year elsewhere. | FT-3.4 |
| c661d23 | FT-3.4 | frontages.js and streets.js model 118 secondary blocks and their side paths in 29 surveys. 18,096 clear routes, 2,040 infantry shortcuts, a destroyed bridge detour and local city UI passed. Collision geometry approximates roof clusters. | FT-7.1 |
| cab8dcc | FT-7.1,7.5 | seats.js and CAPITAL_SCENES.md audit all 186 seats. 45 scene orientations, 14 office layouts, national standards and both US and Chinese capital windows tested. Washington has dedicated artwork. Other capitals use regional scenes. | FT-10.8 |
| cdb45c7 | FT-10.8 | business.py passed reduced motion, ambient captions, desktop, 390px touch, missing Beijing office, and missing Texas survey with WebGL disabled. Fallback controls support keyboard inspection. Low-end hardware was simulated. | Production verification |
| cdb45c7 | Public release | All 21 changed game files matched production against the 96ff136 baseline. Live business, residence and localcity browser flows passed. The earlier live procurement flow passed on acd240a. | Feedback |

**Release verification.** The full npm suite passed. The street and capital tests passed again after adding secondary pedestrian paths. Local Chromium checks covered contracts, station navigation, leadership calls, morning save reloads, decisions, capital windows, order placement, touch and missing imagery. Reduced motion and software rendering were tested through browser settings. Physical low-end devices remain unverified.

Run `node tests/officeWeek.test.mjs` from the project root for the additional campaign continuity test. US, Chinese and Kenyan campaigns completed their visits and seven-day funding reviews with saves between stages. A separate US campaign restored a staged call, questioned the evidence, answered the leader, placed and received a production order and took an approval loss after declining press questions. This is a simulation test with controlled diplomatic conditions.

**Baseline tests** — Under [tests](tests), run the `.test.mjs` files named conversation, cabinet, combined, cityfronts, operations, posture, strongpoints, aerial, borough and integrity. Browser checks are in [tests/ui](tests/ui), including blocks, borough, aerial, defenses, combined, operations, conference and forces.

**Earlier handoffs** — [Command campaign](ROADMAP_COMMAND.md) · [City fronts](ROADMAP_CITY_FRONTS.md) · [Original roadmap](ROADMAP.md) · [Feedback](FEEDBACK.md)
