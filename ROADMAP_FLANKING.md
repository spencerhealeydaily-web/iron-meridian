# Province combat roadmap

## First release · coordinated attacks

- [x] Keep World and Province. Open the local streets directly from Province. Leave manual world zoom available.
- [x] Use the existing street network. Its junctions, footpaths, roadblocks and vehicle restrictions already create different approaches. A hex grid would require a second representation of those routes.
- [x] Preview the lead, direct routes, detours and potential firepower in Group orders. Recheck the streets when the player confirms.
- [x] Let early formations wait up to six game hours outside the objective. Keep the deadline through save and reload. A wing can miss the attack if delayed.
- [x] Measure the final streets at arrival. Give each formation its strongest qualifying pair bonus against local ground troops. Apply the same calculation to automatic and manual attacks. Never add multiple bonuses together.

| Separation | Firepower |
| --- | --- |
| Same street or under 45° | Normal |
| 45° to under 120° | +20% |
| 120° to 180° | +35% |

Each arrival stays eligible for four game hours. If one column arrives at 10 and the other at 13, they have one hour of crossfire. Moving away breaks the pair. Older saved arrivals keep the previous two-street rule until they expire.

## Playtest before tuning

- [ ] Compare a direct push and a flank with identical troops against the same garrison. Record time to capture, losses and hours of crossfire. The direct push should remain useful when speed matters.
- [ ] Close the wing route after issuing orders. Check that a detour changes the result and that the lead can still advance when its own street is clear.
- [ ] Check the order preview and waiting countdown on a phone during a two-front campaign.

## Next decisions

- [ ] If players struggle to predict timing, show both estimated arrival times beside the routes and flag missed windows.
- [ ] If wide flanks dominate, test a defender reserve order that intercepts the exposed wing before increasing defensive stats.
- [ ] Revisit hex movement only if street routes leave too few viable directions across multiple province layouts.

## Province defenses

- [x] Open owned provinces directly in defense planning. Select a position and choose **Fortify** before combat. Up to four positions can have defenses.
- [x] Keep fortresses and bunkers for garrisons, roadblocks for delaying columns and traps for disrupting an approach. Keep repair, bunker reinforcement and dismantling available.
- [x] Remove the local building upgrade menu and construction controls from district orders. Preserve existing city layouts, passive supplies, unfinished projects and world map development.
- [x] Keep scouting and attacking in the same local view. Hide defense construction during combat and in foreign territory.

## World map

- [x] Bundle NASA Blue Marble imagery for the globe. Use the same source for regional views and keep Landsat at close zoom.

## Situation room terrain table

- [x] Use the campaign map, roads, rivers and intelligence contacts. At regional zoom, show city models, miniature units, formation banners and gold movement arrows. Keep compact counters at world scale.
- [x] Open a land formation to see Move, Flank and Hold. Its name opens the detailed roster. Flank previews the paired approach to a local objective and requires a second available formation in the same province.
- [x] Keep the hex overlay visual. It indicates the selected formation and does not represent movement range or replace the street network.
- [ ] Evaluate a tilted camera and true elevation mesh against the current overhead view. Verify picking at borders, under air contacts and behind terrain before changing the projection.
