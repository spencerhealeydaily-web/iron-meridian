#!/bin/bash
# Reproject a geographic RGB GeoTIFF to match NE.scale and translation in game/js/globe.js.
# Run tools/build_satellite.sh to assemble the NASA Blue Marble source.
set -eu
gdalwarp --config GDAL_PAM_ENABLED NO -overwrite -t_srs '+proj=natearth +R=6378137 +units=m +type=crs' \
  -te $(awk 'BEGIN {s=6378137/731.1585762806722;printf "%.3f %.3f %.3f %.3f",-2000*s,-1040.0069821837135*s,2000*s,1039.9930178162865*s}') \
  -dstalpha -ts 4000 2080 -r bilinear -of WEBP -co QUALITY=88 \
  "$1" game/data/earth.webp
