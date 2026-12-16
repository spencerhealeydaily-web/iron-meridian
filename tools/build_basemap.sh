#!/bin/bash
# Natural Earth II, 1:50m, shaded relief with water. Public domain, naturalearthdata.com
# Source https://naturalearth.s3.amazonaws.com/50m_raster/NE2_50M_SR_W.zip
# Pass the extracted GeoTIFF. Match NE.scale and translation in game/js/globe.js.
set -eu
gdalwarp --config GDAL_PAM_ENABLED NO -overwrite -t_srs '+proj=natearth +R=6378137 +units=m +type=crs' \
  -te $(awk 'BEGIN {s=6378137/731.1585762806722;printf "%.3f %.3f %.3f %.3f",-2000*s,-1040.0069821837135*s,2000*s,1039.9930178162865*s}') \
  -ts 4000 2080 -r bilinear -of WEBP -co QUALITY=88 \
  "$1" game/data/earth.webp
