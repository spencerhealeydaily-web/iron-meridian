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
