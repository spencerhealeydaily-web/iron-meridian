# Laredo field test · 1 January 2027

**Decision — publish the playable pilot. Hold final acceptance of the worldwide visual overhaul and human balance review.** The campaign uses the illustrated renderer. The training exercises have separate clocks and saves. They do not add a second set of combat rules to an existing campaign.

[Campaign](https://iron-meridian-2jw.pages.dev/) · [Tabletop](https://iron-meridian-2jw.pages.dev/drills/Laredo.html) · [Movement](https://iron-meridian-2jw.pages.dev/drills/Laredo-movement.html) · [Support](https://iron-meridian-2jw.pages.dev/drills/Laredo-support.html) · [Recorded zoom](Atlas-crossing.mp4)

## Seven Atlas milestones

| ID | Result | Evidence and limits |
|---|---|---|
| M03 | Passed | Removed streamed satellite tiles, static Earth fallback and aerial backdrops from the playable maps. The globe and flat detail use local geography, relief and procedural land cover. Chromium rendered both with networking disabled after startup and stale imagery in Cache Storage. This does not guarantee a first launch offline. |
| M04 | Passed for the corridor | Convoy orders and previews follow the Texas–Tamaulipas approach at crossing 94. Both display anchors are inside the correct polygons. A wheel pass from regional to bridge scale and back preserved selection, path, progress and campaign hour. Scrolling further in at a province seat opens its rendered district. Scrolling out at minimum district zoom returns to the map. |
| B0 | Human check open | [Print kit and tabletop](Laredo.html) cover three openings and seat reversal. [Debrief](Laredo-debrief.md) collects independent explanations. No participant reports were supplied. |
| B1 | Prototype passed | [Movement checks](Laredo-movement-review.md) cover queue priority, overpass access, a delayed flank, facing, reserve and simultaneous orders. The campaign also retains its own flank confirmation and route validation. |
| B3 | Prototype passed | [Support checks](Laredo-support-review.md) cover reconnaissance, artillery, approval and cancellation, false reports, late flights, escorts, alternate exits and rescue. Campaign missions still consume campaign assets. |
| Q02 | Scripted review complete, human check open | [324 pairs and 648 games](Laredo-review.md) identified two high-win openings against Guard twice. Counter then Screen reduced both below 65%. Monitor guard timing before tuning. These games cannot establish player comprehension or preference. |
| Q03 | Release decision recorded | Match the build in the team log with this file and [Beacon's closure trace](../BE-6-replay.json). The last pre-pilot production revision was 04d23ef. |

## Reproduce

Run `npm test`, `node tools/audit-world-art.mjs --gate` and the three `tests/laredo*browser.py` checks. With Chromium installed, set CHROME to its executable and run `tests/ui/satellite.py`, `tests/ui/corridor.py` and `tests/ui/assault.py` with Python and Playwright. Set RECORD=1 to sample the zoom. The six-second clip encodes 60 consecutive wheel steps at 10 fps. It shows a paused campaign with a test convoy positioned along its real order. It measures visual continuity only. The separate closure replay advances the simulation, destroys the bridge at hour one, checks fuel at hour two and compares the detour with restoration at hour three.

Cedar's [five regional registrations](pilot/pilot-scenes-manifest.json) and [14 combat symbols](pilot/battle-visuals-14.svg) are review inputs. The checks validate province IDs, projection math and sprite slots. They do not certify art quality, grant road access or install the symbols on the map. Regional landmarks, worldwide terrain transitions and final art review remain separate team work. The South Texas roads use illustrative intermediate points. The underlying campaign still resolves a single aggregate border edge.

For rollback, redeploy the previously verified Cloudflare Pages deployment for 04d23ef and retain campaign saves. The added daily-income snapshot is optional on load. A production rollback was not performed.
