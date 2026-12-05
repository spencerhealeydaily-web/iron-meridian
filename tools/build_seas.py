"""Sea zones: a grid of ocean regions (~400 km) generated from the map itself.

Each zone is a grid cell of the map that is mostly water. Zones connect to their neighbours only
where water actually meets across the shared edge (no hopping over Panama or Suez), and across the
date line at the map's left/right edge. Each coastal province links to the zones its coast touches.
Zone names come from Natural Earth's named seas (the smallest named sea containing the zone centre).

Inputs (data_dl/): lonlat.bin (tools/build_relief.mjs), ne_10m_geography_marine_polys.geojson
Writes into game/data/world.json:
  W.seas = { size, names: [...], z: [[x, y, lon, lat, nameIdx], ...], nb: [[zone, ...], ...],
             shore: [[province, zone, zone...], ...] }
Usage: python3 -I tools/build_seas.py <data_dl dir> <world.json>
"""
import sys, json, math
import numpy as np
from PIL import Image, ImageDraw

DL, WORLD = sys.argv[1], sys.argv[2]
W = json.load(open(WORLD)); w, h, q = W['w'], W['h'], W['q']; P = W['provinces']
CELL = 40  # map units per zone side (~400 km at the equator)

# land raster: province id per pixel (same method as build_terrain.py)
arcs = [np.array(d, np.float64).reshape(-1, 2).cumsum(0) / q for d in W['arcs']]
def ring_xy(ring):
    pts = []
    for ai in ring:
        a = arcs[~ai][::-1] if ai < 0 else arcs[ai]
        pts.extend(map(tuple, a if not pts else a[1:]))
    return pts
img = Image.new('I', (w, h), -1); d = ImageDraw.Draw(img)
for p in sorted(P, key=lambda p: -p.get('area', 0)):
    for poly in p['g']: d.polygon(ring_xy(poly[0]), fill=p['id'])
PID = np.asarray(img, np.int32)
LL = np.fromfile(f'{DL}/lonlat.bin', dtype=np.float32).reshape(h, w, 2)
globe = ~np.isnan(LL[..., 0])
WATER = (PID < 0) & globe

# zones: grid cells at least 35% water (by area of the globe inside the cell)
gw, gh = math.ceil(w / CELL), math.ceil(h / CELL)
zid = -np.ones((gh, gw), np.int32); Z = []
for gy in range(gh):
    for gx in range(gw):
        y0, x0 = gy * CELL, gx * CELL; blk = WATER[y0:y0 + CELL, x0:x0 + CELL]; inside = globe[y0:y0 + CELL, x0:x0 + CELL].sum()
        if inside < CELL * CELL * 0.15 or blk.sum() < max(40, 0.35 * inside): continue
        ys, xs = np.nonzero(blk); cx, cy = x0 + xs.mean(), y0 + ys.mean()
        # move the centre onto a water pixel near the centroid
        k = np.argmin((xs + x0 - cx) ** 2 + (ys + y0 - cy) ** 2); cx, cy = x0 + xs[k], y0 + ys[k]
        lon, lat = LL[int(cy), int(cx)]
        zid[gy, gx] = len(Z); Z.append([round(float(cx), 1), round(float(cy), 1), round(float(lon), 2), round(float(lat), 2), -1])
print('zones', len(Z))

# neighbours: only where water meets across the shared boundary
def water_line(x0, y0, x1, y1):  # count of water pixels on both sides along a boundary
    return int(WATER[y0:y1, x0:x1].sum())
nb = [set() for _ in Z]
for gy in range(gh):
    for gx in range(gw):
        a = zid[gy, gx]
        if a < 0: continue
        x0, y0 = gx * CELL, gy * CELL
        if gx + 1 < gw and zid[gy, gx + 1] >= 0:  # right
            xb = x0 + CELL; s = (WATER[y0:y0 + CELL, xb - 1] & WATER[y0:y0 + CELL, min(xb, w - 1)]).sum()
            if s >= 3: nb[a].add(int(zid[gy, gx + 1])); nb[zid[gy, gx + 1]].add(int(a))
        if gy + 1 < gh and zid[gy + 1, gx] >= 0:  # down
            yb = y0 + CELL; s = (WATER[yb - 1, x0:x0 + CELL] & WATER[min(yb, h - 1), x0:x0 + CELL]).sum()
            if s >= 3: nb[a].add(int(zid[gy + 1, gx])); nb[zid[gy + 1, gx]].add(int(a))
        for dx in (-1, 1):  # diagonals: the 6x6 block round the shared corner must be mostly water
            if 0 <= gx + dx < gw and gy + 1 < gh and zid[gy + 1, gx + dx] >= 0:
                cxp = x0 + (CELL if dx > 0 else 0); cyp = y0 + CELL
                blk = WATER[max(0, cyp - 3):cyp + 3, max(0, cxp - 3):cxp + 3]
                if blk.size and blk.mean() > 0.8: b = int(zid[gy + 1, gx + dx]); nb[a].add(b); nb[b].add(int(a))
# date line: zones touching the map's left edge link to zones at the right edge at a similar latitude
edgeL = [i for i, z in enumerate(Z) if z[2] < -170]; edgeR = [i for i, z in enumerate(Z) if z[2] > 170]
for i in edgeL:
    for j in edgeR:
        if abs(Z[i][3] - Z[j][3]) < 4.5: nb[i].add(j); nb[j].add(i)

# straits and canals the grid is too coarse to see: link the nearest zones on either side
STRAITS = [('Bosporus and Dardanelles', (30.0, 42.3), (25.3, 39.6)), ('Danish Straits', (13.0, 55.2), (11.3, 57.2)),
           ('Aland Sea', (20.5, 61.8), (19.8, 59.0)), ('Bab-el-Mandeb', (42.2, 14.5), (45.5, 12.2)),
           ('Suez Canal', (33.2, 28.3), (32.3, 32.2)), ('Strait of Hormuz', (55.5, 26.3), (58.0, 24.8)),
           ('Panama Canal', (-79.5, 10.6), (-79.5, 7.6)), ('Kerch Strait', (36.0, 45.8), (36.8, 44.6))]
def nearest(lon, lat, skip=()):
    best, bd = -1, 1e9
    for i, z in enumerate(Z):
        if i in skip: continue
        dd = (z[2] - lon) ** 2 * math.cos(math.radians(lat)) ** 2 + (z[3] - lat) ** 2
        if dd < bd: best, bd = i, dd
    return best
straits = []
for nm, a, b in STRAITS:
    i = nearest(*a); j = nearest(*b, skip={i})
    if i != j and j not in nb[i]: nb[i].add(j); nb[j].add(i)
    straits.append([i, j, nm])
# leftover splinters (a cell or two cut off by the grid): join to the nearest zone of the main sea
def comps():
    comp = [-1] * len(Z); out = []
    for s0 in range(len(Z)):
        if comp[s0] >= 0: continue
        st = [s0]; comp[s0] = len(out); mem = []
        while st:
            u = st.pop(); mem.append(u)
            for v in nb[u]:
                if comp[v] < 0: comp[v] = comp[s0]; st.append(v)
        out.append(mem)
    return comp, out
comp, groups = comps(); main = max(range(len(groups)), key=lambda k: len(groups[k]))
for k, g in enumerate(groups):
    if k == main or len(g) > 8: continue
    if all(45 < Z[i][2] < 56 and 36 < Z[i][3] < 48 for i in g): continue  # the Caspian is a lake: no way out
    best = min(((math.hypot(Z[i][0] - Z[j][0], Z[i][1] - Z[j][1]), i, j) for i in g for j in groups[main]), default=None)
    if best and best[0] < CELL * 1.6: nb[best[1]].add(best[2]); nb[best[2]].add(best[1])
comp, groups = comps()
print('components', len(groups), sorted(len(g) for g in groups))

# shores: zones whose water touches each coastal province (4-neighbour contact), else the nearest zone
coastP = [p for p in P if p.get('coast')]
touch = {}
ys, xs = np.nonzero(PID >= 0)
for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
    y2, x2 = np.clip(ys + dy, 0, h - 1), np.clip(xs + dx, 0, w - 1); m = WATER[y2, x2]
    pz = zid[np.clip(y2[m] // CELL, 0, gh - 1), np.clip(x2[m] // CELL, 0, gw - 1)]; pp = PID[ys[m], xs[m]]
    ok = pz >= 0
    for a, b in zip(pp[ok], pz[ok]): touch.setdefault(int(a), set()).add(int(b))
zx = np.array([z[0] for z in Z]); zy = np.array([z[1] for z in Z])
shore = []
for p in coastP:
    zs = touch.get(p['id'], set())
    if not zs:  # small island or narrow coast: nearest zone centre
        dd = np.hypot(zx - p['x'], zy - p['y']); k = int(np.argmin(dd));
        if dd[k] < CELL * 3: zs = {k}
    if zs: shore.append([p['id']] + sorted(zs))

# names: smallest Natural Earth named sea containing each zone centre (rasterised in lon/lat)
MAR = json.load(open(f'{DL}/ne_10m_geography_marine_polys.geojson'))['features']
EW, EH = 3600, 1800; names = []; nimg = Image.new('I', (EW, EH), -1); nd = ImageDraw.Draw(nimg)
def polys(g): return [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []
def area(f): return sum(abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(r[0], r[0][1:]))) for r in polys(f['geometry']))
for f in sorted(MAR, key=lambda f: -area(f)):  # biggest first, so smaller seas paint over the oceans
    nm = f['properties'].get('name') or f['properties'].get('label');
    if not nm: continue
    idx = len(names); names.append(nm)
    for poly in polys(f['geometry']): nd.polygon([((lo + 180) / 360 * EW, (90 - la) / 180 * EH) for lo, la in poly[0]], fill=idx)
NIM = np.asarray(nimg, np.int32)
for z in Z:
    x = int((z[2] + 180) / 360 * EW) % EW; y = min(EH - 1, max(0, int((90 - z[3]) / 180 * EH)))
    v = NIM[y, x]
    if v < 0:  # fall back to the nearest named water within ~5 degrees
        win = NIM[max(0, y - 50):y + 50, max(0, x - 50):x + 50]; vals = win[win >= 0]
        v = int(np.bincount(vals).argmax()) if len(vals) else -1
    z[4] = int(v)
W['seas'] = {'size': CELL, 'names': names, 'z': Z, 'nb': [sorted(s) for s in nb], 'shore': shore, 'st': straits}
json.dump(W, open(WORLD, 'w'), separators=(',', ':'))
iso = sum(1 for s in nb if not s)
print('sea zones', len(Z), 'links', sum(len(s) for s in nb) // 2, 'isolated', iso, 'coastal provinces linked', len(shore), '/', len(coastP), 'named', sum(1 for z in Z if z[4] >= 0))
