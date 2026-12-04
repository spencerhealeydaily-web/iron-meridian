// Climate and seasons (no DOM; runs in Node). DESIGN.md "Terrain and environment".
// Seasons follow the real calendar and each province's latitude, elevation and climate:
//  - winter snow closes high passes to vehicles (the snowline falls with latitude); tunnels stay open
//  - mud stops vehicles: the spring thaw and autumn rains of the continental steppe and forest belt
//    (rasputitsa), and the monsoon / wet season of the tropics
//  - cold and heat wear armies down without Cold-Weather or Desert equipment
import { START_DATE } from './state.js';

export function dayOfYear(t) { const d = new Date(START_DATE + Math.floor(t / 24) * 86400000); return Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000); }
const TAU = Math.PI * 2;
// 0..1: how deep into winter a latitude is today (peaks mid-January north, mid-July south)
export function winter(lat, doy) { const peak = lat >= 0 ? 15 : 196; return Math.max(0, Math.cos(TAU * (doy - peak) / 365)); }
export function summer(lat, doy) { const peak = lat >= 0 ? 196 : 15; return Math.max(0, Math.cos(TAU * (doy - peak) / 365)); }
// the height above which a pass is snowed shut in deep winter, by latitude
export function snowline(lat) { const a = Math.abs(lat); return a < 23 ? 4500 : a < 30 ? 3800 : Math.max(900, 2000 - (a - 30) * 20); }
const cov = (W, p, k) => (W.provinces[p].t?.lc?.[W.terrain.cover.indexOf(k)] || 0) / 100;
const zone = (W, p) => W.terrain.climate[W.provinces[p].t?.cz ?? 2];

// mud: rasputitsa in continental / subarctic lowlands; wet season in the tropics. Returns 0..1 and a name.
export function mud(W, p, doy) {
  const pr = W.provinces[p]; const z = zone(W, p); const lat = pr.lat, lon = pr.lon;
  const soft = cov(W, p, 'farmland') + cov(W, p, 'steppe') + cov(W, p, 'forest') + cov(W, p, 'wetland') + cov(W, p, 'jungle');
  if (soft < 0.4) return { m: 0 };
  const eastPlain = z === 'temperate' && lat > 44 && lon > 22 && lon < 140; // Ukraine and southern Russia: the classic rasputitsa, despite the nearby sea
  if (((z === 'continental' || z === 'subarctic') && lat > 40) || eastPlain) { // thaw: late March to early May; rains: mid-October to late November
    const spring = doy >= 75 && doy <= 130, autumn = doy >= 285 && doy <= 330; if (spring || autumn) return { m: 0.6 * soft, name: spring ? 'spring thaw mud' : 'autumn rains, mud' };
  }
  if (z === 'tropical' || (Math.abs(lat) < 28 && cov(W, p, 'desert') < 0.3)) {
    const sAsia = lat > 5 && lat < 30 && lon > 60 && lon < 125, wAfr = lat > 4 && lat < 16 && lon > -20 && lon < 45;
    if ((sAsia || wAfr) && doy >= 160 && doy <= 270) return { m: 0.7 * soft, name: sAsia ? 'monsoon' : 'wet season' };
    if (lat < -3 && lat > -25 && (doy >= 335 || doy <= 90)) return { m: 0.55 * soft, name: 'wet season' };
  }
  return { m: 0 };
}

// What the season does to one land border today: { v, f, closed, why, snow, mud }
function edgeSeason(W, from, e, doy) {
  const T = W.terrain; const to = e.to; const pr = W.provinces[to]; const lat = (W.provinces[from].lat + pr.lat) / 2;
  let v = 1, f = 1, closed = false, why = null, snow = false;
  if (e.mv?.mountain) {
    const roads = (e.terr?.cross || []).map(i => T.crossings[i]).filter(c => c.road);
    const tunnel = roads.find(c => c.k === 'tunnel'); // road tunnels (Mont Blanc, Fréjus, Gotthard...) stay open all winter
    const named = tunnel || roads.sort((a, b) => a.el - b.el)[0]; // otherwise the lowest named road over the border
    const el = tunnel ? 0 : named ? named.el : e.terr.pass; const w = winter(lat, doy);
    if (w > 0.45 && el > snowline(lat)) { closed = true; snow = true; f = 0.5; why = `${named ? named.n : 'the pass'} (${el.toLocaleString()} m) is snowed shut until spring`; }
    else if (w > 0.25 && el > snowline(lat) - 400) { v = 0.6; f = 0.75; snow = true; }
  }
  const md = mud(W, to, doy); const mv = 1 - md.m, mf = 1 - md.m * 0.4;
  // sv/sf: snow on the crossing (a tunnel avoids it); mv/mf: mud in the province you drive into (nothing avoids it)
  return { sv: +v.toFixed(3), sf: +f.toFixed(3), mv: +mv.toFixed(3), mf: +mf.toFixed(3), closed, why, snow, mud: md.m > 0 ? md.name : null };
}
// recompute every land border for today's date (cheap: once a day and after loading)
export function updateSeasons(G) {
  const doy = dayOfYear(G.S.t); if (G._doy === doy) return; G._doy = doy;
  G.W.edges.forEach((es, from) => { for (const e of es) if (!e.sea && e.mv) e.sn = edgeSeason(G.W, from, e, doy); });
}

// Province weather today, for the UI and attrition
export function provSeason(W, p, t) {
  const doy = dayOfYear(t); const pr = W.provinces[p]; const z = zone(W, p); const lat = pr.lat;
  const w = winter(lat, doy), s = summer(lat, doy); const alat = Math.abs(lat);
  const name = alat < 23 ? (mud(W, p, doy).m ? 'Wet season' : 'Dry season') : w > 0.6 ? 'Winter' : s > 0.6 ? 'Summer' : (lat >= 0 ? (doy < 172 ? 'Spring' : 'Autumn') : (doy < 172 ? 'Autumn' : 'Spring'));
  const coldRaw = (z === 'polar' ? 1 : 0) + (cov(W, p, 'ice') > 0.3 ? 1 : 0) + ((z === 'subarctic' || z === 'highland' || z === 'continental') && w > 0.6 ? (z === 'continental' ? 0.5 : 1) : 0);
  const hotRaw = cov(W, p, 'desert') > 0.3 && s > 0.5 && alat < 40 ? 1 : 0;
  const md = mud(W, p, doy);
  return { name, cold: Math.min(1, coldRaw), hot: hotRaw, mud: md.m > 0 ? md.name : null, winter: +w.toFixed(2) };
}
// daily wear: strength lost per day (fraction of max) for an army in this province, by unit gear
export function wearToday(W, p, t, n) {
  const ps = provSeason(W, p, t); const has = id => !!n && n.techs.includes(id);
  const cold = ps.cold && !has('cold1') ? 0.02 * ps.cold : 0, hot = ps.hot && !has('desert1') ? 0.015 : 0; // per day, of max strength
  return { cold, hot, total: cold + hot, ps };
}
