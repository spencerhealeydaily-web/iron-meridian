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
