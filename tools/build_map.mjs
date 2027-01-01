// Builds game/data/world.json from Natural Earth data.
// Usage: node build_map.mjs <prov.topo.json> <a0.geojson> <places.geojson> <out.json>
import fs from 'fs';
import * as topo from 'topojson-client';
import * as d3 from 'd3-geo';

const [,, topoPath, a0Path, placesPath, outPath] = process.argv;
const T = JSON.parse(fs.readFileSync(topoPath));
const A0 = JSON.parse(fs.readFileSync(a0Path)).features;
const PLACES = JSON.parse(fs.readFileSync(placesPath)).features;
const objName = Object.keys(T.objects)[0];
const geoms = T.objects[objName].geometries;

// ---- sovereign mapping ----
const sovHome = {};
for (const f of A0) { const p = f.properties; if (p.HOMEPART === 1 || p.TYPE === 'Sovereign country') sovHome[p.SOV_A3] ??= p.ADM0_A3; }
for (const f of A0) { const p = f.properties; if (p.ADM0_A3 === p.SOV_A3 || p.TYPE === 'Sovereign country') sovHome[p.SOV_A3] = sovHome[p.SOV_A3] || p.ADM0_A3; }
const a0by = Object.fromEntries(A0.map(f => [f.properties.ADM0_A3, f.properties]));
const EXTRA = { CLP: 'FRA', ESB: 'GBR', WSB: 'GBR', GIB: 'GBR', KAB: 'KAZ', UMI: 'USA', USG: 'USA', CSI: 'AUS' };
function owner(adm0) {
  if (EXTRA[adm0]) return EXTRA[adm0];
  const p = a0by[adm0]; if (!p) return null;
  return sovHome[p.SOV_A3] || adm0;
}

// ---- projection ----
const W = 4000;
const proj = d3.geoNaturalEarth1().fitWidth(W, { type: 'Sphere' });
const H = Math.ceil(d3.geoPath(proj).bounds({ type: 'Sphere' })[1][1]);

// decode arcs to absolute lon/lat
const { scale, translate } = T.transform;
const absArcs = T.arcs.map(arc => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; }); });
// projected, quantized to 0.5px, delta-encoded
const Q = 2;
const pArcs = absArcs.map(arc => {
  let px = 0, py = 0; const out = [];
  for (const pt of arc) {
    const p = proj(pt); const qx = Math.round(p[0] * Q), qy = Math.round(p[1] * Q);
    if (out.length && qx === px && qy === py) continue;
    out.push(qx - px, qy - py); px = qx; py = qy;
  }
  if (out.length < 4) { const p = proj(arc[arc.length - 1]); out.push(Math.round(p[0]*Q) - px, Math.round(p[1]*Q) - py); }
  return out;
});

// arc usage -> coastal
const arcUse = new Map();
const walk = (g, fn) => { const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []; for (const poly of polys) for (const ring of poly) for (const a of ring) fn(a < 0 ? ~a : a); };
geoms.forEach((g, i) => walk(g, a => { if (!arcUse.has(a)) arcUse.set(a, new Set()); arcUse.get(a).add(i); }));

const nbs = topo.neighbors(geoms);
const features = geoms.map(g => topo.feature(T, g));

// keep list
const keep = []; const idx = new Map();
geoms.forEach((g, i) => { const o = owner(g.properties.adm0_a3); if (!o || g.type == null || g.properties.adm0_a3 === 'ATA') return; idx.set(i, keep.length); keep.push(i); });

// province populations from cities
const provsByCountry = {};
keep.forEach(i => { const c = geoms[i].properties.adm0_a3; (provsByCountry[c] ||= []).push(i); });
const cityPop = new Map(), cities = new Map();
const bboxes = new Map(keep.map(i => [i, d3.geoBounds(features[i])]));
function inBox(b, lon, lat) { return lat >= b[0][1] && lat <= b[1][1] && (b[0][0] <= b[1][0] ? lon >= b[0][0] && lon <= b[1][0] : lon >= b[0][0] || lon <= b[1][0]); }
for (const f of PLACES) {
  const p = f.properties; const lon = p.longitude, lat = p.latitude;
  let cands = provsByCountry[p.adm0_a3] || [];
  let hit = cands.find(i => inBox(bboxes.get(i), lon, lat) && d3.geoContains(features[i], [lon, lat]));
  if (hit === undefined) hit = keep.find(i => inBox(bboxes.get(i), lon, lat) && d3.geoContains(features[i], [lon, lat]));
  if (hit === undefined) continue;
  cityPop.set(hit, (cityPop.get(hit) || 0) + (p.pop_max || 0));
  const pp = proj([lon, lat]); const list = cities.get(hit) || []; list.push({ n: p.name, pop: p.pop_max || 0, cap: p.adm0cap === 1, x: pp[0], y: pp[1] }); cities.set(hit, list);
}

// ---- provinces ----
const provinces = keep.map((i, k) => {
  const g = geoms[i]; const f = features[i]; const props = g.properties;
  // label point: centroid of largest polygon, projected
  let best = f.geometry; if (best.type === 'MultiPolygon') { let ba = -1; for (const poly of best.coordinates) { const a = d3.geoArea({ type: 'Polygon', coordinates: poly }); if (a > ba) { ba = a; best = { type: 'Polygon', coordinates: poly }; } } }
  const c = d3.geoCentroid(best); const pc = proj(c);
  let coast = false; walk(g, a => { if (arcUse.get(a).size === 1) coast = true; });
  // Single-use river boundary arcs can look like an ocean shoreline.
  if (["ARG:Formosa", "PRY:Presidente Hayes"].includes(props.adm0_a3 + ":" + props.pname)) coast = false;
  const cl = (cities.get(i) || []).sort((a, b) => b.pop - a.pop);
  return {
    id: k, n: props.pname, c: owner(props.adm0_a3), a0: props.adm0_a3,
    x: Math.round(pc[0] * 10) / 10, y: Math.round(pc[1] * 10) / 10,
    lon: Math.round(c[0] * 100) / 100, lat: Math.round(c[1] * 100) / 100,
    area: Math.round(props.area_sqkm || d3.geoArea(f) * 40589641),
    coast, city: cl[0]?.n || null, cap: cl.some(x => x.cap), cpop: cityPop.get(i) || 0,
    g: g.type === 'Polygon' ? [g.arcs] : g.arcs,
    nb: nbs[i].filter(j => idx.has(j)).map(j => idx.get(j)),
  };
});

// sea links between coastal provinces
const coastal = provinces.filter(p => p.coast);
const R = 6371;
const dist = (a, b) => d3.geoDistance([a.lon, a.lat], [b.lon, b.lat]) * R;
for (const p of coastal) {
  const all = coastal.filter(q => q !== p && !p.nb.includes(q.id) && q.c !== '__').map(q => [q, dist(p, q)]).sort((a, b) => a[1] - b[1]);
  let cands = all.filter(([, d]) => d < 1100).slice(0, 5);
  if (cands.length < 2) cands = all.slice(0, 2); // remote islands (e.g. Hawaii) still get a sea route
  p.sea = cands.map(([q]) => q.id);
}
for (const p of coastal) for (const q of p.sea) { const o = provinces[q]; o.sea ||= []; if (!o.sea.includes(p.id)) o.sea.push(p.id); }

// ---- countries & population distribution ----
const countries = {};
for (const p of provinces) {
  if (!countries[p.c]) {
    const a = a0by[p.c] || {};
    countries[p.c] = { code: p.c, name: a.NAME || a.ADMIN || p.c, pop: a.POP_EST || 0, gdp: a.GDP_MD || 0, cont: a.CONTINENT || '', sub: a.SUBREGION || '', econ: a.ECONOMY || '', income: a.INCOME_GRP || '', iso2: a.ISO_A2_EH || '' };
  }
}
// population per province: for each source adm0, distribute its pop by city share + area share
const byA0 = {};
for (const p of provinces) (byA0[p.a0] ||= []).push(p);
for (const [a0, list] of Object.entries(byA0)) {
  const pop = (a0by[a0]?.POP_EST) || 20000;
  const totArea = list.reduce((s, p) => s + p.area, 0) || 1;
  const totCity = list.reduce((s, p) => s + p.cpop, 0);
  // city-weighted with a small per-province floor, plus a little sqrt(area) for rural population
  const floor = totCity * 0.06 / list.length;
  const totSq = list.reduce((s, p) => s + Math.sqrt(p.area), 0) || 1;
  const wPop = p => totCity > 0 ? 0.95 * (p.cpop + floor) / (totCity * 1.06) + 0.05 * Math.sqrt(p.area) / totSq : p.area / totArea;
  const wGdp = p => totCity > 0 ? 0.97 * (p.cpop + floor) / (totCity * 1.06) + 0.03 * Math.sqrt(p.area) / totSq : p.area / totArea;
  for (const p of list) {
    p.pop = Math.round(pop * wPop(p));
    const gdp = (a0by[a0]?.GDP_MD) || 50;
    p.gdp = Math.round(gdp * wGdp(p) * 10) / 10;
  }
}
for (const p of provinces) { delete p.cpop; delete p.a0; }
for (const c of Object.values(countries)) { c.provs = provinces.filter(p => p.c === c.code).length; }

// graticule + sphere outline (projected polylines)
const line = coords => coords.map(c => proj(c)).filter(Boolean).map(([x, y]) => [Math.round(x * 2) / 2, Math.round(y * 2) / 2]);
const grat = [];
for (let lon = -180; lon <= 180; lon += 15) { const pts = []; for (let lat = -85; lat <= 85; lat += 2.5) pts.push([lon, lat]); grat.push(line(pts)); }
for (let lat = -75; lat <= 75; lat += 15) { const pts = []; for (let lon = -180; lon <= 180; lon += 2.5) pts.push([lon, lat]); grat.push(line(pts)); }
const outline = []; for (let lat = -90; lat <= 90; lat += 2) outline.push([-180, lat]); for (let lat = 90; lat >= -90; lat -= 2) outline.push([180, lat]);
// towns for map labels: [name, x, y, population in thousands, national capital 0/1, province id], biggest first
const kOf = new Map(keep.map((i, k) => [i, k])); const towns = [];
for (const [hit, list] of cities) for (const c of list) if (c.pop >= 100000 || c.cap) towns.push([c.n, Math.round(c.x * 2) / 2, Math.round(c.y * 2) / 2, Math.round(c.pop / 1000), c.cap ? 1 : 0, kOf.get(hit)]);
// The simplified river boundary puts both Laredos in Tamaulipas. Match the
// named city and country rather than hard-coding a generated province index.
const texas = provinces.find(q=>q.c==='USA' && q.n==='Texas');
for(const town of towns) {
  const hit=provinces[town[5]];
  if(texas && town[0]==='Laredo' && hit?.c==='MEX' && hit.n==='Tamaulipas') town[5]=texas.id;
}
towns.sort((a, b) => b[4] - a[4] || b[3] - a[3]);
const out = { w: W, h: H, q: Q, arcs: pArcs, provinces, countries, grat, towns, outline: line(outline.map(([lo, la]) => [lo + (lo < 0 ? 1e-6 : -1e-6), la])) };
fs.writeFileSync(outPath, JSON.stringify(out));
console.log('provinces', provinces.length, 'countries', Object.keys(countries).length, 'size', fs.statSync(outPath).size, 'H', H);
