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

## Still needed (highest priority first)
| id | name | category | note |
|---|---|---|---|
| anti_aircraft_infantry | Anti-Aircraft Infantry | infantry | soldier aiming a shoulder-fired air-defence missile upward (now reuses the anti-tank soldier) |
| mortar | Mortar | artillery | two-person mortar team with a tube on a baseplate (now reuses the field gun) |
| amphibious_assault_ship | Amphibious Assault Ship | naval | flat-deck ship with helicopters and a stern well deck (now reuses a warship) |
| drone_swarm | Drone Swarm | air | a cluster of small quadcopter/fixed-wing drones flying together |
| bridging_unit | Bridging Unit | ground | armoured vehicle carrying a folding bridge |
| crane_rig | Crane & Winch Rig | ground | military truck crane |
| ropeway_rig | Ropeway Rig | infantry | soldiers with a small cableway tower and cable |

## Nice to have
- Every existing unit again as its own large image (512 px+), so cards and close zoom are sharp.
  Current sprites are cut from one sheet and are only 100–200 px wide.

## Log
- 2026-12-15 (Claude): cut the reference sheet into 46 units + 23 spares, wrote units.json, wired sprites into
  panels and the map. Waiting on the pictures above.
