# Beacon M08 land record coverage

Run `node tools/check-world-land.mjs` from the repository root. The JSON output identifies the exact bytes tested. Each range gives the first and last ID (inclusive), records, errors and warnings. A structural error exits 1. A missing reverse edge is a review warning.

Base commit `04d23efd78e7f0fc770d58b6f802511cbf85504f`, Node 24.22.3. Input `game/data/world.json` SHA-256 `bbbe585d3104525aeccd7c72d2ad6bb928e94deb0a7beacf6d8582e2e742a476`.

All 2,788 land records across 28 ranges passed. Checked 13,278 directed neighbor references. No exceptions for ID alignment, country code membership, finite x/y/latitude/longitude, neighbor lists, missing IDs, duplicates, self-links or asymmetric links. Empty neighbor lists are valid for islands.

| Land IDs | Records | Errors | Warnings |
|---|---:|---:|---:|
| 0–99 | 100 | 0 | 0 |
| 100–199 | 100 | 0 | 0 |
| 200–299 | 100 | 0 | 0 |
| 300–399 | 100 | 0 | 0 |
| 400–499 | 100 | 0 | 0 |
| 500–599 | 100 | 0 | 0 |
| 600–699 | 100 | 0 | 0 |
| 700–799 | 100 | 0 | 0 |
| 800–899 | 100 | 0 | 0 |
| 900–999 | 100 | 0 | 0 |
| 1000–1099 | 100 | 0 | 0 |
| 1100–1199 | 100 | 0 | 0 |
| 1200–1299 | 100 | 0 | 0 |
| 1300–1399 | 100 | 0 | 0 |
| 1400–1499 | 100 | 0 | 0 |
| 1500–1599 | 100 | 0 | 0 |
| 1600–1699 | 100 | 0 | 0 |
| 1700–1799 | 100 | 0 | 0 |
| 1800–1899 | 100 | 0 | 0 |
| 1900–1999 | 100 | 0 | 0 |
| 2000–2099 | 100 | 0 | 0 |
| 2100–2199 | 100 | 0 | 0 |
| 2200–2299 | 100 | 0 | 0 |
| 2300–2399 | 100 | 0 | 0 |
| 2400–2499 | 100 | 0 | 0 |
| 2500–2599 | 100 | 0 | 0 |
| 2600–2699 | 100 | 0 | 0 |
| 2700–2787 | 88 | 0 | 0 |

This checks graph structure only. It cannot verify historical or geographical accuracy, legal movement, sea zones, rendering, or the M08 visual exit test. Rerun when the input digest changes.

## Follow-up on the campaign validation branch

[Province review list](world-map/province-review.csv) · Rebuild with `node tools/world-review.mjs > docs/world-map/province-review.csv`. Store human decisions separately by province ID and build. The inventory flags 114 provinces with no land neighbors, both banks of the Laredo crossing and the two inland sea corrections. Isolation can be legitimate. Do not invent a route to clear a flag.

The new digest appears in [the source register](BE-M02-provenance.md). All 13,278 directed land links still pass. Chromium drew 2,788 district thumbnails at 120 × 80 and found no blank or transparent frames or missing road networks. The sweep began before the inland correction. Comparing scene and mirror assignments identified 11 affected IDs. A second pass drew those IDs again on the corrected build with zero failures.

```sh
export CHROME=/usr/bin/chromium
python tests/ui/worldSweep.py
PROVINCES=559,560,562,565,568,573,574,2338,2340,2342,2343 python tests/ui/worldSweep.py
CAPTURE_DIR=/tmp/pilot python tests/ui/openingViews.py
```

The last command captures six regions at four zoom levels on two screen sizes. It checks the camera center, pixel variation and continuity of ownership and orders. For production art coverage, use a new capture directory per build and add `--all` to select every land province. Use `--resume` only on the same build. The complete set requires 22,304 frames. Thumbnails cannot replace full opening review or independent geography checks.

The category counts reconcile to 40, 178 and 372 cumulative art slots. The 40 unique pilot names are reservations. Counting names, scene types or screenshots as accepted artwork would overstate progress.
