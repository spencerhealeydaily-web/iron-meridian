#!/usr/bin/env bash
# Bundle NASA GIBS Blue Marble at the level below the live regional tiles.
# 10 x 5 tiles at 36 degrees per tile span the entire globe.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export work
seq 0 49 | xargs -P 6 -n 1 bash -c '
  url="https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/BlueMarble_ShadedRelief_Bathymetry/default/500m/3/$(($1/10))/$(($1%10)).jpeg"
  file=$(printf "%s/%02d.jpg" "$work" "$1")
  curl -fsSL --retry 3 "$url" -o "$file" && test "$(identify -format "%wx%h" "$file")" = 512x512
' _
montage "$work"/*.jpg -tile 10x5 -geometry +0+0 "$work/world.png"
gdal_translate -a_srs EPSG:4326 -a_ullr -180 90 180 -90 "$work/world.png" "$work/world.tif"
bash tools/build_basemap.sh "$work/world.tif"
