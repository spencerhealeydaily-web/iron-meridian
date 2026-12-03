#!/usr/bin/env bash
# Downloads Natural Earth source data and builds the simplified province topology.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data_dl && cd data_dl
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
curl -sSL -o a1.geojson "$NE/ne_10m_admin_1_states_provinces.geojson"
curl -sSL -o a0.geojson "$NE/ne_50m_admin_0_countries.geojson"
curl -sSL -o places.geojson "$NE/ne_10m_populated_places_simple.geojson"
python3 - <<'EOF'
import json
D={'GBR','SVN','LVA','PHL','UGA','ITA','FRA','MKD','AZE','MLT','IRL','KOS','BFA','HUN','GIN','THA','VNM','JPN'}
a=json.load(open('a1.geojson'))
for x in a['features']:
    p=x['properties']; k=p['adm0_a3']; r=p.get('region')
    if k in D and r: p['gid']=k+'|'+r; p['pname']=r
    else: p['gid']=p['adm1_code']; p['pname']=p['name'] or p['gn_name'] or p['admin']
    x['properties']={kk:p[kk] for kk in ['gid','pname','adm0_a3','admin','area_sqkm']}
json.dump(a,open('a1_slim.geojson','w'))
EOF
(cd ../tools && npm i --silent)
../tools/node_modules/.bin/mapshaper a1_slim.geojson -dissolve2 gid copy-fields=pname,adm0_a3,admin sum-fields=area_sqkm \
  -simplify 4% keep-shapes -filter-slivers min-area=50km2 -o format=topojson quantization=60000 prov.topo.json
# Natural Earth shaded relief (public domain), shipped inside matplotlib's basemap-data wheel
if [ ! -f shadedrelief.jpg ]; then
  python3 -m pip download --no-deps basemap-data -d wheel -q
  python3 -c "import zipfile,glob; z=zipfile.ZipFile(glob.glob('wheel/basemap_data-*.whl')[0]); open('shadedrelief.jpg','wb').write(z.read('mpl_toolkits/basemap_data/shadedrelief.jpg'))"
  rm -rf wheel
fi
echo "data ready in data_dl/"
