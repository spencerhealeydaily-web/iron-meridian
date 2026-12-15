# Territorial control playtest

## How to play

Select an army to inspect it. Choose **Move** to preview a route or **Attack** to target an enemy province. Zoom in and point at a province to see its objectives. Select a marker to prioritize it. On arrival, the army panel also lets you prioritize a site, which helps in small provinces where markers can overlap. **Auto secure** lets the army choose its next objective. Use **Hold** to stop a march or air mission. Troops holding ground still participate in occupation. **Escape** or **Cancel** leaves existing orders intact. Right-click remains a direct order shortcut. Shift adds a waypoint.

| Occupation meter | What is happening |
| --- | --- |
| 0% | The enemy holds the province. |
| 30% | Ground troops have arrived. Stripes mark the front, and the original owner retains the province. |
| 30–70% | Objective progress contributes in proportion to the site's weight. The province report shows the actual share held separately. |
| 70–100% | The invader has military control. A five-hour consolidation starts once the invader holds at least 70% of objective weight. |
| 100% | The existing transfer rules award the province or liberate an ally. The front closes. |

A force can work on one site at a time. Additional armies spread out by default. Ground combat pauses progress and interrupts consolidation. Abandoned partial work lapses. Captured sites remain vulnerable to counterattack. Air and naval forces never claim sites. The port, transport and fort objectives affect supply, rail income and defensive bonuses. Industry and other seized sites reduce the owner's output. Economic and supply totals update on the game's usual daily cadence.

## Implementation checklist

| Area | Status and scope |
| --- | --- |
| Source audit | Inspected simulation, saves, AI, campaign design, roadmap, UI, map layers and vehicle art. Work is isolated on the feature branch. |
| Strategic view | Political tint, important forces, reduced labels, gold boundaries and contested shading. |
| Regional view | Terrain textures, relief, forests, farmland, routes, river borders and selected or contested objectives. |
| Province view | Cached interior samples, actual city coordinates where available, shoreline search, town and industrial art, level badges and smoke for upgraded industry. |
| Buildings | All nine existing construction types have three tiers. Works and objective landmarks have standalone art. No new construction categories or independent building damage model. |
| Territory | Three to six weighted sites per province. Rules in `game/js/territory.js` control weight, duration, resistance, threshold and consolidation. Combat and interprovince travel still use the province graph. Distances between sites are abstracted. |
| Orders | Explicit selection, targeting, priority, hold and cancellation. Group orders, touch controls and existing domain-specific commands remain available. |
| Panels | Readiness, local morale, expandable firepower, ownership, objectives, output and building status. Existing unit stats, queues and costs remain. |
| Interface | Focus outlines, touch targets, compact reports, stable panel updates, and fixes for a blocked drawer and the security commander's conflicting panel name. |
| Art coverage | 144 sprites including 19 architecture families. Local styles cover houses, halls, civic landmarks, farms, workshops and stations. Higher industrial tiers and technical buildings share models. These are regional interpretations. Local historical accuracy requires further review. |
| Saves | Active fronts and priorities serialize with the campaign. Older partial captures convert to weighted progress when a game is initialized. Geometry and loaded images stay outside saves. |
| Performance | Offscreen and low-zoom culling, cached district positions, per-tick site data, shared textures, unchanged-panel reuse. Software WebGL on the test host remains slow. |
| Validation | See the branch progress entry and PR for results. Real-device touch, live hosted services and every possible campaign state remain unverified. |

The map filters nearby markers when space is tight. The province report still lists every site. Site placement represents a plausible district within a province. Only the towns, coastlines and borders come from actual map geometry. A province-level crop or terrain classification cannot establish a precise mine or rail station location.

## Regression checks

Run `npm test`, `node tests/sim.test.mjs 30 HTI`, and `bash tests/ui/run_all.sh`. The standalone `python3 -I tests/ui/territory.py` starts its own loopback server and accepts the CHROME environment variable for a system browser. See DEPLOY.md for the local D1 and mock provider setup used by tests/web/site.py.

## Browser captures

| Before in central Europe | Regional view after |
| --- | --- |
| ![Before](before.jpg) | ![After](regional.jpg) |

| Strategic | Province |
| --- | --- |
| ![North America](strategic.jpg) | ![Pennsylvania](province.jpg) |

| Army inspection | Simulated incursion |
| --- | --- |
| ![Selected army](inspect.jpg) | ![Occupation](incursion.jpg) |

## Regional architecture

Each panel shows a representative country for one family. The six sprites are the village, hall, civic landmark, farm, workshop and station.

![Regional architecture examples](architecture.jpg)

## Touch controls

![Army inspection in a 390px mobile viewport](phone.png)
