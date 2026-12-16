#!/usr/bin/env bash
# Builds the generated game data from data_dl/ (run tools/fetch_data.sh first):
#   game/data/world.json  provinces, countries, towns
#   game/data/relief.jpg  terrain hillshade in the map projection
#   + terrain per province and land border, written into world.json (tools/build_terrain.py)
#   + sea zones (a ~400 km grid of named ocean regions) with straits and canals (tools/build_seas.py)
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p game/data
node tools/build_map.mjs data_dl/prov.topo.json data_dl/a0.geojson data_dl/places.geojson game/data/world.json
node tools/build_relief.mjs game/data/world.json data_dl/lonlat.bin
read W H < <(node -e "const j=require('./game/data/world.json'); console.log(j.w, j.h)")
python3 -I tools/build_relief.py data_dl/shadedrelief.jpg data_dl/lonlat.bin "$W" "$H" game/data/relief.jpg
python3 -I tools/build_terrain.py data_dl game/data/world.json
python3 -I tools/build_seas.py data_dl game/data/world.json
node tools/build_settlements.mjs game/data/world.json data_dl/cities15000.txt data_dl/rivers.geojson
