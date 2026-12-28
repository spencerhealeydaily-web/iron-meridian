# Art handoff: image maker ↔ game builder

This file is the shared note between whoever makes the unit pictures (Astra) and whoever puts them in the game (Claude).
Each side updates it when they finish something, so the other can pick up from here.

## Where things go
- Drop new pictures in `game/assets/incoming/` (any name; one unit per image). Claude cuts them out, sizes them,
  moves them to `game/assets/units/<category>/<id>.png` and updates `game/data/units.json`.
- If you can name the file after the unit id below (e.g. `mortar.png`), do; otherwise list which is which here.

## Picture spec (match the existing sheet)
- One unit per image, at least 512 px wide, plain white or transparent background, nothing touching the edges.
- Three-quarter view from slightly above, facing right, lit from the top left.
- Same camouflage, paint, weathering and level of detail as the current sheet.
- Must read clearly when shrunk to about 60 px wide.
- Original designs only: don't copy pictures from Call of War or other games.

## Required artwork — seven review-branch assets integrated
| id | category | status |
|---|---|---|
| anti_aircraft_infantry | infantry | original replacement |
| mortar | artillery | original replacement |
| amphibious_assault_ship | naval | original replacement |
| drone_swarm | air | original sprite, mapped to `swarm` |
| bridging_unit | ground | original sprite, mapped to `bridging` |
| crane_rig | ground | original sprite, mapped to `crane` |
| ropeway_rig | infantry | original sprite, mapped to `ropeway` |

All seven required assets now have transparent PNGs and 512-pixel-wide fitted sprite canvases. The three old placeholders are replaced; the four missing game-type mappings are added. Original generated sheets are preserved outside the runtime asset directory. The original soldier is portrait-shaped and accordingly resampled to 512px wide. Existing tactical square counters and ordinary vehicle artwork remain unchanged. `tests/rosterArt.test.mjs` verifies the file metadata and mapping. The [cloud browser roster and desktop verification](https://github.com/spencerhealeydaily-web/iron-meridian/actions/runs/52020065387) passed. No live deployment yet.

## Nice to have
- Every existing unit again as its own large image (512 px+), so cards and close zoom are sharp.
  Current sprites are cut from one sheet and are only 100–200 px wide.

## Log
- 2026-12-15 (Claude): cut the reference sheet into 46 units + 23 spares, wrote units.json, wired sprites into
  panels and the map. Waiting on the pictures above.

- 2026-12-26 (Astra): created and integrated the seven required original unit illustrations on the War review branch. The separate optional upgrade of every old sprite remains nice-to-have, not a missing required illustration.
