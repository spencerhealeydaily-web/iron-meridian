# Campaign validation · January 1, 2027

**Decision** Keep this build on the review branch. The two new playable pilots pass their simulation and browser checks. Human studies, archived source evidence, production artwork and sustained device performance remain open.

[Movement](Laredo-movement.html) · [Support](Laredo-support.html) · [Tabletop](Laredo.html) · [Study guide](Study-guide.md) · [Province inventory](province-review.csv)

## Atlas and Beacon assignments

| Item | Evidence on this branch | What remains |
|---|---|---|
| B0 · Laredo | Three openings, eight-turn reports, reversed seats and independent debrief fields | Each player explains a route, flank or retreat |
| Q02 · Balance | 324 scripted pairs, 648 games. Scout then build won 53 of 72 and Road then scout won 52 of 72 against Guard twice | Collect comparable human games. Investigate the guard response before changing costs |
| M02 · Geography | Verified projection and two-way shore links. Removed 11 false sea routes and preserved both Laredo banks | [Source register](../BE-M02-provenance.md) still lacks exact historic archives. Verify pilot geography against independent references |
| M08 · World coverage | [All district thumbnails](../BE-M08-coverage.md), per-province scene list and 40/178/372 budget checks | Complete production art, capture the full 22,304-view set on that art and review opening views |
| M09 · Release | Static scan found 73 roster entries, zero missing files and zero satellite lines. Offline-after-load, corridor, accessibility and performance probes exercised the campaign | Real-device performance, remaining visual review and release decision |
| B2 · Terrain | Standalone orchard simulation and browser checks passed | Carry rules into campaign only after player review |
| B4 · Command | Standalone quick and direct orders share a resolver. The defender only responds to visible patrols. Tests cover handoff, flight conservation and replay | Full multi-front command and player workload review |
| B6 · Beta | Tested isolated restore from the prior build, legacy district state, observation, replay, accessibility and loading | Broader device and campaign acceptance |
| Q01 · Study | Blank schedules, independent feedback, seat validation, replay and workload flags | Observe 8–12 real players. No human sessions have been counted |

## Reproduce the new mechanics

In **Orchard approach**, send engineers and advance twice. The crew clears debris and lays one section. Each crossing admits one unit per window. Three armor passages wear out the track. The last unit reaches the opposite bank, and the next waits for maintenance. A canopy strike removes cover and blocks the track until the crew clears and rebuilds it.

Choose an empty grove and start a burn. The warning gives one planning window. Rain, occupation or a crew assigned to containment cancels threatened ignition. Burning and smoldering close affected routes. The scar loses concealment. Spread uses the saved seed and only the three eligible cells. The exercise has one buildable track and three supply sections. It does not simulate freehand engineering across the campaign.

In **Support**, draft the suggested order to edit it, or delegate up to three windows in solo play. A protected reserve decision stops automation for approval. Reload restores completed windows from the order history. Switching from an automated window to manual orders keeps any active flight. Selecting a different exercise side starts a new exercise. Pass and play retains the handover curtain.

## Rollback rehearsal

Keep the original save export and the old build together. Restore that export in the matching build if rollback is needed. Progress made after the export will be absent. The rehearsal does not certify loading a newer save in an older game.

```sh
base=$(mktemp -d)
git archive f1851b6 package.json game/js game/data/world.json | tar -xC "$base"
node tests/campaign-rollback.mjs "$base"
```

The fixture occupies a district in Tamaulipas and assigns a reserve. It reloads the old campaign in the candidate, reloads the migrated copy, restores the baseline from the original export and upgrades a second time. Ownership, progress, army count and the reserve slot must match throughout.

## Performance context

The four-front harness simulated 24 hours in 688 ms and the following week in 4.10 s in this workspace. City entry took 1.28 s. The 508 ms forced redraw figure invalidates the entire base layer on every step. It is a stress measure. Use `tests/ui/cameraBench.py` for warm camera motion. Headless timings vary with concurrent processes and cannot certify a phone.

## Pilot captures

[Desktop contact sheet](validation/desktop.jpg) · [Mobile contact sheet](validation/mobile.jpg)

Each region has four frames at camera scales 3, 12, 48 and 150. In reading order the groups show East Kazakhstan, Bavaria, Texas, Amazonas, Bali and Greater London. The desktop sheet has one region per row and the mobile sheet has two. The captures use the campaign anchors. The Texas frame centers on the state anchor. The separate crossing run follows the Laredo convoy.

All 48 frames passed the automated checks for a visible center, pixel variation and unchanged ownership and orders. The close views repeat a similar central building and dense town footprint, particularly in East Kazakhstan and Bavaria. On the narrow view, Texas formation badges cover part of the center. Keep these issues open for the illustrated scenes and recheck at the same scales. No human ratings have been assigned.

## Final run

All 76 test files passed across the initial run and reruns. The first run stopped at the old Laredo ownership assertion. The corrected test checks the unchanged raw coordinates and Texas jurisdiction. The remaining tests ran from that file onward. The 60-day simulation completed with finite GDP, national and unit values. The tabletop browser run passed nine games at each width. Movement and support passed at 1366, 1920 and 390 pixels. The baseline and candidate each completed 60 recorded zoom steps with district entry, return and a bridge state change.

The warm camera benchmark ran without the other checks competing for CPU. Each viewport used 60 animation frames after warmup, reduced motion and the loopback server. Ready time includes selecting the US and starting the campaign. Transfer is the browser resource timing sum. Heap counts sampled JavaScript memory only.

| Viewport | Ready | Transfer | Peak heap | Median frame | 95th percentile | Base redraws |
|---|---:|---:|---:|---:|---:|---:|
| 1366 × 768 | 11.74 s | 6.57 MB | 157.9 MB | 16.7 ms | 33.3 ms | 0 |
| 390 × 844, touch emulated | 6.96 s | 6.48 MB | 123.7 MB | 16.7 ms | 33.4 ms | 0 |

During concurrent testing, median intervals increased to 66.7 and 49.9 ms respectively. Repeat under load on the target devices before setting performance budgets. The comparison video uses fixed playback cadence and is unsuitable for measuring frame rate.
