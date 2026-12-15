# Unit sprites

One transparent PNG per unit design, cut from the unit reference sheet the game owner supplied (made with Astra).
Folders: ground, infantry, air, naval, artillery, special, plus extra (spare pictures from the sheet).

`game/data/units.json` lists every sprite: id, name, category, image path, pixel size, ground anchor
(where the unit touches the ground, as fractions of width and height), movement type, role, the game unit
type it belongs to (`gameType`) and how many stand together on the map (`formation`). `gameTypes` says which
design each existing game unit type shows. Entries with `placeholder` reuse another picture and still need
their own image.

To swap a picture, replace the PNG (any size, transparent background) and update `width`/`height` in units.json.
