# Field order handoff

## Desktop behavior

On the flat map, select a formation or choose a member of a stack and click a destination. A friendly destination recommends Reinforce. A hostile or neutral target offers Assault when eligible. Modify order expands the alternatives. The earlier screen showed five competing actions and defaulted to Occupy. An explicit Attack on the old panel held at the gate until manually switched to automatic control.

Authorize assault hands the city advance to the commander. Review war declaration is a distinct step only when diplomatic permission is needed. Cancelling either screen must leave the army in place. Gather intel keeps a session draft while the satellite terminal is open. Return through Resume plan to review the latest report. Saving an unapproved draft is local to the current game session.

Open Daily brief → Field operations to follow an approved assault or withdraw it. Follow opens the lead formation on approach and the city when a front exists. The logistics desk holds the final mission report. A manual waypoint, site hold or contextual movement command remains a separate order.

## Simulation contract

- `orderSummary(G,p,order)` returns game-hour travel estimates, minimum supply, readiness, capture goal, risk categories and dated observations. It reads friendly units and recorded intelligence. Conflicting observations remain visible. The game cannot reliably time the end of combat. Exposure is a qualitative planning aid.
- `startAssault(G,units,p,owner,expected)` accepts only an approved war with unchanged routes. Each expected route includes formation ID, origin and ordered province IDs. This function never declares war. No additional authorization fee applies.
- `S.assaults` is optional on old saves. Each record has a serial `id`, player `owner`, original `opponent`, province `dest`, formation `ids`, original `routes`, named `commander`, `authorized` hour, frozen `forecast`, expected arrival `eta`, approach `oil`, initial unit count, `phase`, timestamped `events` and current `progress`. Arrival is an estimate, with no automatic expiration. The existing front timer governs the capture deadline.
- `checkAssaults` precedes movement. `updateAssaults` follows combat and transfer. Approach → City gate → Urban combat → Consolidating can reverse if a required area is lost. The record observes those changes. Only territory logic awards control.
- A terminal record gets `ended` and `result` once. Mission reports compare assigned units with those still in the original formations. A split or merge can change that count. It is not a casualty tally. Active records survive history pruning.
- Add new kinds through the same validation path. Keep old records readable when adding fields. Recheck targeting and diplomacy after any deferred approval.

## Regression checks

Run `node tests/attacking.test.mjs` and `python3 tests/ui/assault.py` from the repository root. The tests isolate the Texas crossing, exercise both peaceful and wartime previews, inject a dated reconnaissance report, authorize, inspect, withdraw, reload at the gate and check a single final report. The transfer test advances the city simulation in isolation after reload.

## Blitz

Choose Modify order → Blitz with a fully armored column and a clear land route. The initial advance has a 45% speed bonus, 75% higher hourly fuel use and three times normal march fatigue. It ends automatically when fatigue, supply, fuel or a damaged route prevents continuation. Normal gate and capture requirements remain in effect. Check the operation in the Daily brief for the reason. The estimate uses the available burst hours at planning time.

## Encircle and Siege (AT-08 review candidate)

Modify order includes Encircle and Siege. Both use the existing war approval, route revalidation and gate-control rules. The projected external supply corridor excludes the target itself as a source and uses the known supply network; the actual operation also responds to delivery interruptions. A changed forecast requires another review. These are abstract campaign rules, not automatic province capture.

Encircle maintains a gate hold and reports the isolation timer (12 in-game hours for the maintained state). Siege adds a 48-hour pressure meter, a bounded province morale effect and a reversible defender supply penalty. An open corridor, loss of gate control or insufficient attacker supply resets isolation and lowers pressure. The Daily brief shows current status; withdrawing or changing orders ends the assignment. Optional containment fields preserve existing save records. The balance constants are initial gameplay tuning, not historical estimates.

Run `node tests/containment.test.mjs` for the new simulation regression. `tests/ui/desktopOrders.py` now exercises both choices and cancellation at both desktop sizes. Local Chromium was missing; the GitHub cloud desktop workflow subsequently verified the interactive path.

## Raid and Occupy (AT-09 review candidate)

Raid is a limited four-game-hour contact patrol from a secure neighboring land province with at least 50% supply. Use the normal war confirmation and movement. Raid parties can fight, but cannot claim sites or count toward occupation. After the patrol they return using ordinary land movement. A lost return corridor pauses the return and retries; no teleportation or new war is authorized. Withdrawal shortens the patrol and begins the same safe return. Split and merge are unavailable while the patrol is assigned, keeping the saved group intact. The operation closes with one report when surviving formations return.

Occupy requires an existing war and a locally secured gate, Capitol and enough areas without contested sites. It sends a supplied formation to the Capitol. The ordinary city-control timer remains the only way to transfer a province; a garrison order cannot award ownership. Legacy fronts retain their existing control rules.

`node tests/raid.test.mjs` verifies the refusal, return, blocked corridor, continued no-capture condition and saved report. `desktopOrders.py` includes both new choices and verifies unavailable Occupy at a neutral border. GitHub cloud desktop verification subsequently passed.

## Commanders (AT-13 review candidate)

Each eligible formation's fictional commander has a deterministic, save-compatible profile. Experience remains the existing rank system. Competence, preferred tempo (aggression), specialty, loyalty and mission reputation contribute transparently to the appointment recommendation. These are abstract game scores; no real-world military advice or unseen information enters the estimate. The player may choose another committed formation's commander under Appoint commander, and the choice is retained in local drafts and through authorization and campaign saves. A completed or interrupted operation updates the selected surviving commander's record once. Older general names and experience are preserved; profiles are materialized on appointment, never during a preview.

`node tests/commanders.test.mjs` exercises each scoring component, role fit, officer selection and one-time mission credit. The desktop assault test covers multi-selection, draft recall and authorized appointment. The cloud desktop verification workflow passed for AT-08/09 and now verifies AT-13.

## Desktop checks

- At 1366 × 768 and 1920 × 1080, open a stacked square, choose a formation, click the neighboring province, expand Modify order, cancel and reopen. The earlier screen made a static gate hold look like a complete attack. Assault now delegates the advance. An unavailable choice explains the restriction.
- The primary button during war authorizes the selected order once. The neutral-border path has one additional confirmation. Gather intel is optional. A fresh observation appears on the resumed plan alongside any conflicting prior report.
- Check [regional detail](docs/attacking/tactical.png) and the [world view](docs/attacking/world.png) against the map after visual changes. Both are browser captures from the development campaign.

## Linked air and sea support (AT-19–23 review candidate)

Each authorized operation may have optional saved `support` records. They
reference real formation IDs, not copied armies. The quote is read-only.
Scheduled air support reserves the wing, rechecks its runway, range, supply,
turnaround and approved fuel, and uses the normal hourly air-mission resolver.
A report distinguishes missed, intercepted, reported hit (not independently
confirmed), and established friendly cover. A surviving wing enters turnaround.
Airlifts reserve the national transport pool, use the existing flight and
landing service, and can join the operation only via the existing march
rules and reinforcement permissions after secure staging. Sea transport uses
secure friendly departure and arrival ports, a real serviceable escort fleet,
and the normal movement clock. Loading takes two hours; a convoy waits for
its escort at the next sea leg. If an escort or port is lost, the convoy
attempts safe diversion/landfall without relocating units magically. Costs
record actual support expenditures and convoy/fleet movement rather than
duplicating ordinary operation charges. These are game abstractions.

The operation overlay is read-only and renders the player's authorized
operations: selectable arrows/status, reinforcement routes, available friendly
supply links and observed contested sites. Detailed links and labels are
suppressed at world zoom. Unit symbols remain unmodified.

### Local facility effects (AT-25)

The gate and 13-area rule do not change. The current legal owner receives
provincial facility services only while the corresponding district is held
without a contested or in-progress capture. Recapture restores access, and
provincial transfer clears the front so the new owner starts with normal
facility rules. Old pre-city-rule fronts retain their original fort behavior.

| District | Effect during a modern front | Reversal |
| --- | --- | --- |
| Capitol | Local legal defender fire falls 15% if the Capitol is disputed or lost; existing site output loss on capture. National-capital treasury/research shock happens only at provincial transfer. | Secure the Capitol. |
| Research laboratory (communications) | Same local coordination loss, not another multiplier; cyber communications disruption and these two sites use the worst single factor. Labs also retain their existing connected research export. | Secure the lab. |
| Airbase | Aircraft recruitment denied if the facility is disputed or lost; air transport still requires a secure province and permission. | Recapture, then clear the battle for runway use. |
| City gate/junction | A capture attempt cuts the legal owner's through-supply and road bonus; connected occupation exports require an undisputed gate or port. | Secure the gate. |
| Depot | Existing local holder supply bonus is bounded; a built strategic relay requires the legal owner, a secured depot and intact gate. | Restore both sites and a connected supply line. |
| Renewable power and hospital | Renewable production follows the provincial owner; local care follows the uncontested hospital holder, with one powered-patient bonus if the grid has the same holder. | Secure the corresponding sites; reconnect power for the extra care. |
| Garrison and built fort | The provincial fort, local garrison, prepared bunker and fortress contribute their strongest applicable damage protection, not a product of duplicate cover. Fort loss disables the provincial bonus; a separate garrison cannot impersonate a fort. | Recapture the fort or redeploy into held local cover. |

### Battle observation (AT-28 verified on review branch)

The existing movable survey camera follows the selected formation and stops
tracking on manual pan, Fit, or loss of the formation. Daylight remains
available; low-light requires a friendly local formation or a drone mission;
the schematic thermal-contact filter requires a friendly active drone/swarm
mission covering the province. No mode supplies additional hidden contacts.
Smoke and damage labels refer to saved combat-hit timestamps, and control
changes are logged when player forces participate. The view uses only
existing campaign fields, with no new save schema. Reduced motion disables
route interpolation; aerial rendering does not require WebGL.

### Battle replay and outcome reports (AT-29)

Authorized operations retain the campaign-time chronology of player command
changes and local manual orders. The result report explains the time spent
under manual control, recorded player orders and automatic assignments paused
during intervention, alongside the actual outcome and saved local damage,
displacement, evacuation and care figures available to the operation. This
uses existing campaign state and does not reveal hidden enemy contacts. The
same-seed regression compares two genuinely simulated campaigns; the replay
is a repeatable test scenario rather than a new rewind or rollback button.
Occupation and reload preserve the existing recovery and facility-outage
records. Prior saves without these optional report details remain readable.
