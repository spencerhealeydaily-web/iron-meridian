# BE-6 | Laredo convoy handoff

Use **crossing 94** and **campaign hour 1** in AT-3 and CE-G7. The campaign represents the Laredo bridges together. A specific street, span or city label cannot establish permission to cross.

## Placement and connections

* Source is the “Laredo bridges” record in [crossings.json](../tools/crossings.json). Its approximate WGS84 longitude and latitude are −99.5°, 27.5°. Natural Earth 1 gives (933.975, 685.470), stored at (934, 685.5) on the 4000 × 2080 world. Use the world transform when zooming. This anchor has campaign precision only.
* [world.json](../game/data/world.json) links Texas 994 and Tamaulipas 996 across the Rio Grande on both directed edges through terrain.crossings[94]. The aggregate carries road and rail flags. Only the road movement is tested. Use save key 994_996. The detour uses the road crossing into Nuevo León 997 and the hill road into 996. Local streets.js layouts provide no surveyed connection to an individual bridge.
* [laredoPreview](../game/js/laredoCrossing.js) reads either bank. Pass the previous observed status for a one-frame restored event. On a fresh load a repaired bridge reads open. Damage lives in campaign bridges, with no second timer. Display reason alongside the proposed path. A closed span can still allow equipped units to cross. Preview alone never authorizes an order. Check wars and request confirmation before changing the route.

## Replay protocol

From the repository root with Node 24, run the command below. Standard output contains a [compact JSON event recording](BE-6-replay.json). Each sample lists hour, province, progress, remaining route, oil, ammo and damage. Repeated timestamps capture actions between ticks.

```sh
node tests/laredo-closure.test.mjs --record > /tmp/laredo.json
```

The USA campaign uses seed 678 and military access to isolate movement from combat. A single armored formation receives an order to Tamaulipas. The harness invokes campaign demolition and the repair completion hook directly. Construction time and repair pricing are outside this fixture.

| Hour | Campaign action | Expected behavior |
|---|---|---|
| 0 | Preview and issue | Direct 994 → 996. Issuing the order costs zero fuel. |
| 1 | Close after one tick | Armor is still in Texas with positive progress. Both banks report closure. Explain the Rio Grande obstruction and offer 994 → 997 → 996. |
| 2 | Resolve stale order | Remain in Texas with zero progress and empty path. No movement charge. |
| 3 | Explicitly accept detour or restore and confirm direct route | No automatic order. The repaired preview returns 994 → 996. |
| 64, 120 | Detour | Enter 997, then arrive in 996. |
| 81 | Repaired route | Arrive directly in 996. |

The test compares every tick through arrival against uninterrupted runs. It rebuilds the world from disk at save checkpoints before and after closure, after stopping, after repair, after reissuing and on entering 997. A reload at hour 1 before demolition also exercises a closure issued after loading.

## Defects isolated on base 2829745

1. On the blocked tick oil fell from 1091.6488 to 1091.6363. Check edge existence and mobility before charging movement or recording support fuel.
2. Reloading at hour 64 dropped the preceding daily income used by the simulation. National oil diverged by about 0.662538 at hour 120 even though the route matched. Restoring the income snapshot alone eliminated that difference. New saves carry lastDailyIncome. Older saves keep their prior fallback until the next daily update.

## Combined acceptance

Atlas can import the preview adapter and reuse the recorded checkpoints. Keep the convoy selected across zoom, display the closure reason and preserve the stopped state through reload. Re-run this test against the combined revision and capture the continuous camera run with the interface on and off. This data replay does not verify camera continuity, visual scale, frame times, mobile input or publication.
