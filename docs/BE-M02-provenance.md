# M02 geographic source register

Beacon reviewed the tracked build chain at `48fc7b7`. This records what the scripts request and what the checked-in outputs contain. The original download dates, archive hashes and exact source revisions remain unverified. Keep M02 open.

## South Texas pilot

The world projection uses Natural Earth 1 at 4000 × 2080. Both the simplified polygon and the source point matter near a border. Resolve a town by coordinates and jurisdiction because the data contains two San Antonios.

| Stored name | Map x, y | Assigned land ID | Review |
|---|---|---|---|
| San Antonio | 950.5, 659.5 | 994 Texas | South Texas selection |
| Corpus Christi | 957, 682.5 | 994 Texas | Check shoreline and harbor at scene scale |
| Laredo | 934, 685.5 | 994 Texas, USA | Corrected for the US bank. Display offset in corridor.js |
| Nuevo Laredo | 933.5, 685.5 | 996 Tamaulipas, MEX | Preserve Mexican bank and legacy site progress |

For Laredo, compare source coordinates on both banks, distinguish Nuevo Laredo and retain the source record ID. Check containment before and after projection and rounding. Store any display offset separately with its reason. Regression must place the US city in Texas and preserve the Mexican bank. Require projected bounds and a coastline overlay for each pilot before approving art. Keep invented roads and units in separate layers.

## Build lineage and reuse

| Input and source | Transformation and output | Rights and remaining evidence |
|---|---|---|
| [Natural Earth vectors](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) at 1:10m for admin 1, places, rivers, lakes, physical and marine regions, 1:50m for admin 0 | tools/fetch_data.sh groups selected regions, simplifies to 4% and removes slivers. build_map.mjs projects boundaries and towns. build_terrain.py derives barriers. build_seas.py builds sea regions. build_settlements.mjs projects rivers. | [Public domain terms](https://www.naturalearthdata.com/about/terms-of-use/). Retain credit and pin the upstream commit. Scale and simplification limit local shoreline and crossing precision. |
| [GeoNames cities15000](https://download.geonames.org/export/dump/) | build_settlements.mjs projects, checks polygon containment, caps and deduplicates places, rounds population to thousands. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) per project credits. Preserve GeoNames link, license and modification notice in README, game/js/handbook.js and redistributed data. Archive dump date, terms and IDs on refresh. |
| [Basemap examples](https://github.com/matplotlib/basemap/tree/develop/doc/examples) etopo20 grid, 20 arc minutes | build_terrain.py interpolates elevation for relief, slopes and border estimates. Too coarse for local bridge placement. | Script identifies NOAA ETOPO. Verify original edition, credit and redistribution terms for these mirrored files before reuse. |
| tools/crossings.json | 106 curated entries. Five explicit province pairs cover both Gotthard tunnels, Fréjus, Col de Tende and Upper Lars. The builder matches other crossings spatially. | Record per-entry source, license, review date and rationale for pinned pairs. A matched border alone cannot establish travel legality. |

## Legacy imagery to retire

* tools/build_satellite.sh fetches NASA GIBS Blue Marble shaded relief with bathymetry. build_basemap.sh reprojects it to game/data/earth.webp. game/js/map.js also loads relief.jpg built from the basemap-data wheel's shadedrelief.jpg. Replace both visual paths with illustrated layers across zoom levels. Check cold loading, offline fallback and transitions for legacy requests and visible flashes.
* A separate dependency survives a renderer change. tools/fetch_data.sh extracts bmng.jpg from an unpinned basemap-data wheel. build_terrain.py uses Blue Marble RGB for cover classification. Replace it with a documented categorical cover source before declaring the build NASA-free. Compare province cover, climate, movement and barrier changes against the frozen world. Verify wheel asset provenance separately for any retained derivatives.

## Recheck at each refresh

Run from repository root.

```sh
sha256sum game/data/world.json tools/crossings.json
node tools/check-world-land.mjs
node - <<'JS'
const w=require('./game/data/world.json');
console.log(w.towns.length,w.settlements.length,w.rivers.length,w.terrain.crossings.length);
for(const t of [...w.towns,...w.settlements])
  if(['San Antonio','Corpus Christi','Laredo'].includes(t[0]))
    console.log(t,w.provinces[t[5]].n,w.provinces[t[5]].c);
JS
```

Baseline counts are 2,959 towns, 5,104 extra settlements, 1,596 river lines and 106 crossing entries. The land validator checks structure. The Laredo assignment demonstrates why a separate geographic review is required.

* world.json SHA-256 `bbbe585d3104525aeccd7c72d2ad6bb928e94deb0a7beacf6d8582e2e742a476`
* crossings.json SHA-256 `9a6e5824909002878f02593903aeddc9cacd38731197fc4bcfc297633b3eee26`

Before a rebuild, freeze each source URL, release, download date, license snapshot and checksum alongside pinned build dependencies. Rebuild in isolation and review differences in IDs, town assignments, crossing pairs and coastline alignment before replacing game data.

## January 1, 2027 follow-up

The earlier checksums identify the baseline. The corrected world has SHA-256 `00c5e2dda137905d8f02190f6890eefb6ad0dc974d63163dba08313d8908806e`. The Laredo display adjustment now handles both data versions without mutating the town coordinates. Formosa in Argentina and Presidente Hayes in Paraguay had single-use inland boundaries that the builder treated as ocean. Removing both flags and their 11 reciprocal sea links leaves 1,204 coastal provinces. The builder now excludes these two country/name pairs. No land adjacency changed.

Run `node tests/world-projection.test.mjs` to check forward and inverse projection, shore flags and two-way zone access. The largest forward difference for 2,788 rounded records was 0.144 map units or less. This measures internal consistency. The exact historical archives still need independent source records.
