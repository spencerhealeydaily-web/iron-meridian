"""Terrain data for every province and every land border, from real open datasets.

Inputs (data_dl/, see tools/fetch_data.sh):
  etopo20data.gz / etopo20lats.gz / etopo20lons.gz  NOAA ETOPO elevation, 20 arc-minute (matplotlib basemap examples)
  bmng.jpg                                          NASA Blue Marble Next Generation true colour (basemap-data wheel)
  ne_10m_rivers_lake_centerlines.geojson            Natural Earth rivers (scalerank: lower = bigger)
  ne_10m_geography_regions_polys.geojson            Natural Earth named ranges, deserts, wetlands, tundra
  ne_10m_lakes.geojson                              Natural Earth lakes
  lonlat.bin                                        lon/lat of every map pixel (tools/build_relief.mjs)
Writes terrain into game/data/world.json in place:
  W.terrain = { cover: [...cover codes], climate: [...], ranges: [names], rivers: [names] }
  province.t   = { e: mean elevation m, mx: highest 90th-pct m, lo: lowest m, r: relief m (p90 - p10),
                   sl: mean slope (m per km), lc: [% per cover code], cz: climate index, rg: range index | -1 }
  province.nbt = one entry per land neighbour in province.nb, aligned by index:
                 [barrier kind, severity 0-3, pass m, crest m, river rank | -1, river index | -1, range index | -1]
                 kind: 0 open, 1 hills, 2 mountains, 3 river; pass = lowest point along the shared border,
                 crest = 75th-percentile elevation along it (how high you must go on a typical line)
Usage: python3 -I tools/build_terrain.py <data_dl dir> <world.json>
"""
import sys, json, gzip, math, os, subprocess
import numpy as np
from PIL import Image, ImageDraw

DL, WORLD = sys.argv[1], sys.argv[2]
Image.MAX_IMAGE_PIXELS = None
W = json.load(open(WORLD)); w, h, q = W['w'], W['h'], W['q']
P = W['provinces']; NP = len(P)

# ---------- elevation (bilinear on the 20' grid) ----------
Z = np.loadtxt(gzip.open(f'{DL}/etopo20data.gz')).astype(np.float32)
LA = np.loadtxt(gzip.open(f'{DL}/etopo20lats.gz')); LO = np.loadtxt(gzip.open(f'{DL}/etopo20lons.gz'))
dlat, dlon = LA[1] - LA[0], LO[1] - LO[0]
def elev(lon, lat):
    lon = np.asarray(lon, np.float64); lat = np.asarray(lat, np.float64)
    x = ((lon - LO[0]) % 360) / dlon; y = np.clip((lat - LA[0]) / dlat, 0, len(LA) - 1.001)
    x0 = np.floor(x).astype(int) % (len(LO) - 1); y0 = np.floor(y).astype(int); fx = x - np.floor(x); fy = y - y0
    x1 = (x0 + 1) % (len(LO) - 1); y1 = np.minimum(y0 + 1, len(LA) - 1)
    return (Z[y0, x0] * (1 - fx) * (1 - fy) + Z[y0, x1] * fx * (1 - fy) + Z[y1, x0] * (1 - fx) * fy + Z[y1, x1] * fx * fy)
# slope: gradient of the grid in metres per km
gy, gx = np.gradient(Z)
kmlat = 111.2 * dlat; kmlon = 111.2 * dlon * np.cos(np.radians(LA))[:, None]
SLOPE = np.hypot(gx / kmlon, gy / kmlat).astype(np.float32)
def slope(lon, lat):
    x = (((np.asarray(lon) - LO[0]) % 360) / dlon).astype(int) % len(LO); y = np.clip(((np.asarray(lat) - LA[0]) / dlat).astype(int), 0, len(LA) - 1)
    return SLOPE[y, x]

# ---------- equirectangular helper rasters (Blue Marble grid, 5400 x 2700) ----------
BM = np.asarray(Image.open(f'{DL}/bmng.jpg').convert('RGB')).astype(np.float32) / 255; EH, EW, _ = BM.shape
def eq_xy(lon, lat): return ((np.asarray(lon) + 180) / 360 * EW).astype(int) % EW, np.clip(((90 - np.asarray(lat)) / 180 * EH).astype(int), 0, EH - 1)
def to_px(coords): return [((lo + 180) / 360 * EW, (90 - la) / 180 * EH) for lo, la in coords]
def polys(geom):
    if geom['type'] == 'Polygon': return [geom['coordinates']]
    if geom['type'] == 'MultiPolygon': return geom['coordinates']
    return []
def lines(geom):
    if geom['type'] == 'LineString': return [geom['coordinates']]
    if geom['type'] == 'MultiLineString': return geom['coordinates']
    return []

# NE regions: ranges (index raster), deserts / wetlands / tundra (flag raster)
REG = json.load(open(f'{DL}/ne_10m_geography_regions_polys.geojson'))['features']
ranges = []; rng_img = Image.new('I', (EW, EH), -1); flag_img = Image.new('L', (EW, EH), 0)
rd, fd = ImageDraw.Draw(rng_img), ImageDraw.Draw(flag_img)
FLAG = {'Desert': 1, 'Wetlands': 2, 'Tundra': 3}
for f in sorted(REG, key=lambda f: -sum(len(r[0]) for r in polys(f['geometry']))):  # big first, small ranges drawn on top
    cla = f['properties']['FEATURECLA']; name = (f['properties'].get('NAME_EN') or f['properties']['NAME'] or '').strip()
    if cla == 'Range/mtn':
        idx = len(ranges); ranges.append(name.title() if name.isupper() else name)
        for poly in polys(f['geometry']): rd.polygon(to_px(poly[0]), fill=idx)
    elif cla in FLAG:
        for poly in polys(f['geometry']): fd.polygon(to_px(poly[0]), fill=FLAG[cla])
RNG = np.asarray(rng_img, np.int32); FLG = np.asarray(flag_img, np.uint8)
# lakes mask (so lakes don't count as land cover)
lake_img = Image.new('L', (EW, EH), 0); ld = ImageDraw.Draw(lake_img)
for f in json.load(open(f'{DL}/ne_10m_lakes.geojson'))['features']:
    for poly in polys(f['geometry']): ld.polygon(to_px(poly[0]), fill=1)
LAKE = np.asarray(lake_img, np.uint8)
# rivers: index raster of the biggest river at each cell (scalerank <= 7)
RIV = json.load(open(f'{DL}/ne_10m_rivers_lake_centerlines.geojson'))['features']
rivers = []; riv_img = Image.new('I', (EW, EH), -1); vd = ImageDraw.Draw(riv_img); rivrank = []
for f in sorted(RIV, key=lambda f: -(f['properties']['scalerank'] or 9)):  # small first, big rivers drawn over them
    sr = f['properties']['scalerank'] or 9
    if sr > 7 or f['properties'].get('featurecla') == 'Lake Centerline': continue
    nm = f['properties'].get('name_en') or f['properties'].get('name') or ''
    if not nm: continue
    idx = len(rivers); rivers.append(nm); rivrank.append(sr)
    for ln in lines(f['geometry']): vd.line(to_px(ln), fill=idx, width=2 if sr <= 3 else 1)
RIVI = np.asarray(riv_img, np.int32); RIVR = np.array(rivrank + [99], np.int32)

# ---------- land cover from Blue Marble colour, NE regions, latitude, elevation ----------
COVER = ['jungle', 'forest', 'farmland', 'steppe', 'desert', 'tundra', 'ice', 'rock', 'wetland', 'urban']
def classify(lon, lat, el):
    x, y = eq_xy(lon, lat); rgb = BM[y, x]; r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, mn = rgb.max(-1), rgb.min(-1); L = (mx + mn) / 2; S = np.where(mx > mn, (mx - mn) / np.maximum(1e-6, 1 - np.abs(2 * L - 1)), 0)
    greenish = (g >= r) & (g >= b)
    c = np.full(L.shape, 3, np.int8)                                     # steppe / dry grass by default
    c[greenish & (L < 0.13)] = 1                                         # dense vegetation
    c[(c == 1) & (np.abs(lat) < 23.5)] = 0                               # ... in the tropics: jungle
    c[greenish & (L >= 0.13) & (L < 0.26)] = 2                           # farmland / grassland
    c[(L >= 0.5) & (r > b + 0.12) & ~greenish] = 4                       # pale sand: desert
    c[(S < 0.13) & (L >= 0.34) & (L < 0.85)] = 7                         # bare grey rock (alpine, highland)
    c[(L >= 0.85)] = 6                                                   # snow / ice
    fl = FLG[y, x]
    c[(fl == 1) & (c != 6)] = 4; c[(fl == 2)] = 8; c[(fl == 3) & (c >= 2) & (c != 6)] = 5
    c[(np.abs(lat) > 62) & ((c == 3) | (c == 2))] = 5                    # high latitude, no trees: tundra
    c[(c == 7) & (el < 1200)] = 3                                        # grey lowland is dry ground, not alpine rock
    return c, LAKE[y, x] > 0

# ---------- province raster in map space ----------
arcs = []
for d in W['arcs']:
    a = np.array(d, np.float64).reshape(-1, 2).cumsum(0) / q; arcs.append(a)
def ring_xy(ring):
    pts = []
    for ai in ring:
        a = arcs[~ai][::-1] if ai < 0 else arcs[ai]
        pts.extend(map(tuple, a if not pts else a[1:]))
    return pts
prov_img = Image.new('I', (w, h), -1); pd = ImageDraw.Draw(prov_img)
for p in sorted(P, key=lambda p: -p.get('area', 0)):
    for poly in p['g']: pd.polygon(ring_xy(poly[0]), fill=p['id'])
PID = np.asarray(prov_img, np.int32)
LL = np.fromfile(f'{DL}/lonlat.bin', dtype=np.float32).reshape(h, w, 2)

ys, xs = np.nonzero(PID >= 0); pid = PID[ys, xs]; lon = LL[ys, xs, 0]; lat = LL[ys, xs, 1]
ok = ~np.isnan(lon); ys, xs, pid, lon, lat = ys[ok], xs[ok], pid[ok], lon[ok], lat[ok]
el = elev(lon, lat); sl = slope(lon, lat); cov, lake = classify(lon, lat, el)
rg = RNG[eq_xy(lon, lat)[1], eq_xy(lon, lat)[0]]
order = np.argsort(pid, kind='stable'); pid, el, sl, cov, lake, rg, lat = pid[order], el[order], sl[order], cov[order], lake[order], rg[order], lat[order]
starts = np.searchsorted(pid, np.arange(NP + 1))

# urban: population density from the game data
CLIM = ['tropical', 'arid', 'temperate', 'continental', 'subarctic', 'polar', 'highland']
# distance (map units, ~10 km) from each province to the nearest coastal province: continental interiors
coastal = np.array([[p['x'], p['y']] for p in P if p.get('coast')])
inland = {p['id']: float(np.min(np.hypot(coastal[:, 0] - p['x'], coastal[:, 1] - p['y']))) for p in P}
for p in P:
    i = p['id']; a, b = starts[i], starts[i + 1]
    if b - a == 0:  # tiny province: sample its label point
        e = elev(p['lon'], p['lat']); e_s = np.array([e]); s_s = np.array([slope(p['lon'], p['lat'])]); c_s, lk = classify(np.array([p['lon']]), np.array([p['lat']]), e_s); r_s = np.array([RNG[eq_xy(p['lon'], p['lat'])[1], eq_xy(p['lon'], p['lat'])[0]]])
    else:
        e_s, s_s, c_s, lk, r_s = el[a:b], sl[a:b], cov[a:b], lake[a:b], rg[a:b]
    land = ~lk if lk.any() and (~lk).any() else np.ones(len(e_s), bool)
    e_l = np.maximum(e_s[land], -450); counts = np.bincount(c_s[land].astype(int), minlength=len(COVER)).astype(float)
    dens = p['pop'] / max(1, p.get('area', 1))
    urban = min(0.9, max(0.0, (dens - 300) / 3000)) if dens > 300 else 0.0
    lc = counts / counts.sum() * (1 - urban); lc[9] = urban
    pct = [int(round(v * 100)) for v in lc]
    mean_e = float(e_l.mean()); p90 = float(np.percentile(e_l, 90)); p10 = float(np.percentile(e_l, 10))
    alat = abs(p['lat']); ice = lc[6]
    cz = 5 if ice > 0.5 or alat > 70 else 6 if mean_e > 1400 else 4 if alat > 57 else 1 if lc[4] + 0.5 * lc[3] > 0.5 else 0 if alat < 23.5 else 3 if alat > 42 and inland[i] > 55 else 2
    rgv = r_s[r_s >= 0]; rgi = int(np.bincount(rgv).argmax()) if len(rgv) > max(1, 0.3 * len(r_s)) else -1
    p['t'] = {'e': round(mean_e), 'mx': round(p90), 'lo': round(float(e_l.min())), 'r': round(p90 - p10), 'sl': round(float(np.mean(s_s[land])), 1), 'lc': pct, 'cz': cz, 'rg': rgi}

# ---------- borders: elevation along the shared border, rivers across the line between centres ----------
arc_sides = {}
for p in P:
    for poly in p['g']:
        for ring in poly:
            for ai in ring: arc_sides.setdefault(ai if ai >= 0 else ~ai, set()).add(p['id'])
pair_arcs = {}
for a, s in arc_sides.items():
    if len(s) == 2: pair_arcs.setdefault(tuple(sorted(s)), []).append(a)
def ll_at(x, y):
    xi = np.clip(np.asarray(x).astype(int), 0, w - 1); yi = np.clip(np.asarray(y).astype(int), 0, h - 1); v = LL[yi, xi]; return v[..., 0], v[..., 1]
def seg_samples(x0, y0, x1, y1, step=1.5):
    n = max(2, int(math.hypot(x1 - x0, y1 - y0) / step)); t = np.linspace(0, 1, n); return x0 + (x1 - x0) * t, y0 + (y1 - y0) * t

KIND = ['open', 'hills', 'mountains', 'river']
stats = {k: 0 for k in KIND}; bsl = []; samp_x, samp_y, samp_pair = [], [], []
for p in P:
    nbt = []
    for qid in p['nb']:
        o = P[qid]; key = tuple(sorted((p['id'], qid)))
        bx, by = [], []
        for a in pair_arcs.get(key, []):
            pts = arcs[a]; bx.extend(pts[:, 0]); by.extend(pts[:, 1])
            for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):  # densify long arc segments
                if math.hypot(x1 - x0, y1 - y0) > 3: sx, sy = seg_samples(x0, y0, x1, y1, 1.5); bx.extend(sx); by.extend(sy)
        lx, ly = seg_samples(p['x'], p['y'], o['x'], o['y'])
        llo, lla = ll_at(lx, ly); good = ~np.isnan(llo)
        prof = elev(llo[good], lla[good]) if good.any() else np.array([p['t']['e'], o['t']['e']])
        if bx:
            blo, bla = ll_at(np.array(bx), np.array(by)); g2 = ~np.isnan(blo)
            be = elev(blo[g2], bla[g2]) if g2.any() else prof
        else:
            be = prof[len(prof) // 3: max(len(prof) // 3 + 1, 2 * len(prof) // 3)]
        be = np.maximum(be, 0); pass_e = float(np.percentile(be, 5)); crest = float(np.percentile(be, 75))
        # steepness where you actually cross: slope at the border and on the middle third of the line between centres
        mid = slice(len(llo) // 3, max(len(llo) // 3 + 1, 2 * len(llo) // 3))
        s_line = slope(llo[good][mid] if good.any() else [p['lon']], lla[good][mid] if good.any() else [p['lat']])
        s_bord = slope(blo[g2], bla[g2]) if bx and g2.any() else s_line
        bs = float(np.percentile(s_bord, 60)) if bx and g2.any() else float(np.percentile(s_line, 60))
        # mountains are high AND steep; high flat plateaus (Kansas-Colorado plains) are not
        sev = 3 if (crest > 2500 and bs > 7) or crest > 3800 else 2 if (crest > 1200 and bs > 6) or (crest > 2200 and bs > 3) else 1 if bs > 5 or (crest > 600 and bs > 3) else 0
        # rivers crossed by the line between the two centres (or running along the border)
        # rivers on the line between centres, but only within ~30 km of the shared border
        lx_g, ly_g = lx[good], ly[good]
        if bx and len(lx_g):
            bxa, bya = np.array(bx)[::max(1, len(bx) // 400)], np.array(by)[::max(1, len(by) // 400)]
            near = np.min(np.hypot(lx_g[:, None] - bxa[None, :], ly_g[:, None] - bya[None, :]), axis=1) < 3
        else:
            near = np.zeros(len(lx_g), bool); near[len(near) // 3: 2 * len(near) // 3 + 1] = True
        rx, ry = eq_xy(llo[good][near], lla[good][near]); hit = RIVI[ry, rx]; hit = hit[hit >= 0]
        if bx:
            bx2, by2 = eq_xy(blo[g2], bla[g2]); bh = RIVI[by2, bx2]; along = (bh >= 0).mean() if len(bh) else 0
            if along > 0.35: hit = np.concatenate([hit, bh[bh >= 0]])
        riv = int(hit[np.argmin(RIVR[hit])]) if len(hit) else -1; rr = int(RIVR[riv]) if riv >= 0 else -1
        rgs = RNG[eq_xy(blo[g2], bla[g2])[1], eq_xy(blo[g2], bla[g2])[0]] if bx else RNG[ry, rx] if len(rx) else np.array([-1])
        bsl.append(bs)
        rgs = rgs[rgs >= 0]; rgi = int(np.bincount(rgs).argmax()) if len(rgs) else -1
        kind = 2 if sev >= 2 else 3 if riv >= 0 and rr <= 5 else 1 if sev == 1 else 0
        stats[KIND[kind]] += 1
        nbt.append([kind, sev, round(pass_e), round(crest), rr, riv, rgi, []])
        if bx and p['id'] < qid:
            k_ = max(1, len(bx) // 60); samp_x.extend(bx[::k_]); samp_y.extend(by[::k_]); samp_pair.extend([(p['id'], qid)] * len(bx[::k_]))
    p['nbt'] = nbt

# ---------- named crossings (tools/crossings.json): attach to the nearest matching border ----------
CR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'crossings.json')))['list']
pts = []
for c in CR: pts += [c['a'], c['b']] if c['k'] == 'sea' else [[c['lon'], c['lat']]]
xy = json.loads(subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'project.mjs')], input=json.dumps({'w': w, 'pts': pts}), capture_output=True, text=True, check=True).stdout)
SX, SY = np.array(samp_x), np.array(samp_y)
def prov_at(x, y):  # province under a map point, or the nearest one within ~40 km
    xi, yi = int(round(x)), int(round(y))
    for r in range(0, 5):
        win = PID[max(0, yi - r): yi + r + 1, max(0, xi - r): xi + r + 1]; v = win[win >= 0]
        if len(v): return int(np.bincount(v).argmax())
    return -1
crossings = []; attached = 0; i_xy = 0
for c in CR:
    rec = {'n': c['n'], 'k': c['k'], 'el': c.get('el', 0), 'road': bool(c.get('road')), 'rail': bool(c.get('rail'))}
    if c['k'] == 'sea':
        (ax, ay), (bx_, by_) = xy[i_xy], xy[i_xy + 1]; i_xy += 2
        pa, pb = prov_at(ax, ay), prov_at(bx_, by_); rec.update({'x': round((ax + bx_) / 2, 1), 'y': round((ay + by_) / 2, 1), 'ax': round(ax, 1), 'ay': round(ay, 1), 'bx': round(bx_, 1), 'by': round(by_, 1)})
        if pa >= 0 and pb >= 0 and pa != pb:
            for u, v in ((pa, pb), (pb, pa)):
                if v not in P[u]['sea'] and v not in P[u]['nb']: P[u]['sea'].append(v)
                P[u].setdefault('seax', []).append([v, len(crossings)])
            rec['p'] = [pa, pb]; attached += 1
        else: print('  sea crossing not attached:', c['n'], pa, pb)
    else:
        x, y = xy[i_xy]; i_xy += 1; rec.update({'x': round(x, 1), 'y': round(y, 1)})
        d = np.hypot(SX - x, SY - y); j = int(np.argmin(d)); pin = None
        if c.get('prov'):
            A = [p_['id'] for p_ in P if p_['n'] == c['prov'][0]]; B = [p_['id'] for p_ in P if p_['n'] == c['prov'][1]]
            pin = next(((a_, b_) for a_ in A for b_ in B if b_ in P[a_]['nb']), None)
            if not pin: print('  pinned border not found:', c['n'], c['prov'])
        if pin or d[j] < 7:
            a, b = pin or samp_pair[j]; rec['p'] = [a, b]; attached += 1
            for u, v in ((a, b), (b, a)): P[u]['nbt'][P[u]['nb'].index(v)][7].append(len(crossings))
        else: print(f'  not attached (nearest border {d[j]*10:.0f} km):', c['n'])
    crossings.append(rec)
print('crossings', len(crossings), 'attached', attached)

W['terrain'] = {'cover': COVER, 'climate': CLIM, 'kinds': KIND, 'ranges': ranges, 'rivers': rivers, 'crossings': crossings}
json.dump(W, open(WORLD, 'w'), separators=(',', ':'))
print('terrain: provinces', NP, 'land borders', sum(stats.values()), stats, 'ranges', len(ranges), 'rivers', len(rivers))
