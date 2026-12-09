// Surface maps of the Frontier (no DOM; runs in Node). ROADMAP_FRONTIER.md F8.
// Each body is a hex grid divided into regions around real features at their real latitude and longitude
// (equirectangular): the Moon's maria, craters and poles, Mars's plains, volcanoes and canyons, the largest asteroids,
// and the named regions of Europa and Titan. Regions have terrain (plains, highlands, crater, canyon, ice, sea),
// adjacency, a centre for labels and units, and a resource where the feature is known for one. Deterministic: the
// same map every time, never saved.

// [name, lat, lon, resource or null]
export const FEATURES = {
  luna: [
    ['Shackleton Crater', -88, 0, 'ice'], ['Peary Crater', 88, 33, 'ice'], ['Malapert Massif', -84, 30, 'ice'], ['Mare Tranquillitatis', 8.5, 31.4, 'he3'], ['Mare Imbrium', 32.8, -15.6, 'he3'], ['Oceanus Procellarum', 18.4, -57.4, 'he3'],
    ['Mare Serenitatis', 28, 17.5, 'metal'], ['Mare Crisium', 17, 59.1, 'metal'], ['Aitken Basin', -53, -169, 'rare'], ['Tycho', -43.3, -11.2, 'metal'], ['Copernicus', 9.6, -20, 'rare'], ['Aristarchus Plateau', 23.7, -47.4, 'rare'],
    ['Mare Nubium', -21, -16.6], ['Mare Frigoris', 56, 1.4], ['Mare Fecunditatis', -7.8, 51.3], ['Mare Nectaris', -15, 35.5], ['Mare Humorum', -24.4, -38.6], ['Mare Vaporum', 13.3, 3.6], ['Mare Orientale', -19.4, -92.8],
    ['Mare Moscoviense', 27.3, 147.9], ['Plato', 51.6, -9.4], ['Clavius', -58.4, -14.4], ['Grimaldi', -5.2, -68.6], ['Apennine Mountains', 18.9, -3.7], ['Korolev', -4, -157], ['Apollo Basin', -36, -151], ['Hertzsprung', 2.6, -128.7],
    ['Mendeleev', 5.7, 140.9], ['Schrödinger', -75, 132.4], ['Mare Smythii', -1.3, 87.3], ['Humboldt', -27, 81], ['Gagarin', -20, 149],
  ],
  mars: [
    ['Jezero Crater', 18.4, 77.5, 'ice'], ['Gale Crater', -5.4, 137.8, 'rare'], ['Olympus Mons', 18.6, -133.8, 'metal'], ['Valles Marineris', -14, -59, 'rare'], ['Hellas Basin', -42.4, 70.5, 'ice'], ['Elysium Planitia', 3, 154.7, 'metal'],
    ['Utopia Planitia', 46.7, 117.5, 'ice'], ['Arcadia Planitia', 47.2, -176.5, 'ice'], ['Tharsis', 1.6, -112.6, 'metal'], ['Argyre Basin', -49.7, -43.4, 'ice'], ['Syrtis Major', 8.4, 69.5, 'metal'], ['Isidis Planitia', 12.9, 87, 'rare'],
    ['Acidalia Planitia', 46.7, -22, 'ice'], ['Meridiani Planum', 0.2, -2.5, 'metal'], ['Noachis Terra', -45, -10, 'rare'], ['Promethei Terra', -64.4, 97, 'ice'],
    ['Chryse Planitia', 28.4, -40], ['Amazonis Planitia', 24.8, -164], ['Tempe Terra', 40, -71], ['Lunae Planum', 10, -67], ['Terra Sabaea', 2, 42], ['Terra Cimmeria', -34, 145], ['Terra Sirenum', -39.7, -150],
    ['Arabia Terra', 21, 6], ['Xanthe Terra', 2, -45], ['Planum Boreum', 86, 15], ['Planum Australe', -84, 160], ['Alba Mons', 40, -109], ['Daedalia Planum', -25, -125], ['Solis Planum', -26, -89], ['Hesperia Planum', -21, 110],
    ['Malea Planum', -65, 65], ['Vastitas Borealis', 68, -90], ['Cydonia', 40.7, -9.5], ['Nili Fossae', 22, 75], ['Mawrth Vallis', 22, -16], ['Aeolis Mensae', -2, 140], ['Terra Meridiani', -10, 20], ['Margaritifer Terra', -10, -25], ['Thaumasia', -35, -75],
  ],
  belt: [
    ['Ceres', 0, -150, 'ice'], ['Vesta', 15, -95, 'metal'], ['Pallas', -18, -45, 'metal'], ['Hygiea', 12, 5, 'ice'], ['16 Psyche', -10, 55, 'rare'], ['Eunomia', 20, 105, 'metal'], ['Juno', -15, 150, 'metal'], ['Interamnia', 25, -15, 'ice'],
    ['Sylvia', -25, -120], ['Cybele', 25, 60], ['Euphrosyne', -25, 15], ['Davida', 5, 130], ['Eros', -5, -70], ['Bennu', 5, 85],
  ],
  europa: [
    ['Conamara Chaos', 9.7, -86.6, 'ice'], ['Thera Macula', -47, -180 + 1, 'ice'], ['Pwyll Crater', -25, -89, 'rare'], ['Tyre', 33.6, -146.4, 'ice'], ['Agenor Linea', -42, 177, 'rare'],
    ['Minos Linea', 45, -160], ['Rhadamanthys Linea', 20, -160], ['Annwn Regio', 0, -30], ['Dyfed Regio', 10, 90], ['Tara Regio', -10, 75], ['Falga Regio', 30, 120], ['Cilix', 2, 182 - 360], ['Manannán', 20, 120 - 90], ['Callanish', -16, 26], ['Moytura Regio', -55, 75],
  ],
  titan: [
    ['Kraken Mare', 68, -50, 'ice'], ['Ligeia Mare', 79, -110, 'ice'], ['Shangri-La', -10, 165, 'rare'], ['Xanadu', -10, 100, 'metal'], ['Selk Crater', 7, -160, 'rare'],
    ['Punga Mare', 85, 20], ['Ontario Lacus', -72, 175], ['Belet', -7, 105 + 140 - 360], ['Fensal', 15, 30], ['Aztlan', -10, 20], ['Adiri', -10, -150], ['Dilmun', 15, -175], ['Tui Regio', -20, 125], ['Menrva', 20, 87], ['Sotra Patera', -14, 40], ['Hotei Regio', -26, 78],
  ],
  venus: [
    ['Ishtar Terra', 70, 27.5, 'rare'], ['Maxwell Montes', 65.2, 3.3, 'metal'], ['Aphrodite Terra', -5.8, 104.8, 'rare'], ['Beta Regio', 25.3, -77, 'metal'], ['Lada Terra', -60, 20],
    ['Alpha Regio', -22, 5, 'rare'], ['Atla Regio', 9.2, -160], ['Themis Regio', -37, -76], ['Phoebe Regio', -6, -77.7, 'metal'], ['Lakshmi Planum', 68.6, -20.1],
    ['Guinevere Planitia', 22, -35], ['Sedna Planitia', 42.7, -19.1], ['Niobe Planitia', 21, 112], ['Aino Planitia', -40.4, 94.5], ['Lavinia Planitia', -47.3, -9.1], ['Imdr Regio', -43, -148],
  ],
  ganymede: [
    ['Galileo Regio', 35, -145, 'ice'], ['Uruk Sulcus', 0, -160, 'ice'], ['Osiris', -38, -166, 'rare'], ['Tros', 11, -27, 'rare'], ['Marius Regio', 0, -200 + 360, 'metal'], ['Nicholson Regio', -20, 0],
    ['Perrine Regio', 40, 30, 'metal'], ['Barnard Regio', 10, 10], ['Gilgamesh', -62, 125, 'ice'], ['Enki Catena', 38, 13], ['Memphis Facula', 15, 132], ['Harpagia Sulcus', -15, 50, 'ice'], ['Arbela Sulcus', -20, 10], ['Philus Sulcus', 50, -150],
  ],
  callisto: [
    ['Valhalla', 14.7, -56, 'ice'], ['Asgard', 32.2, 140, 'ice'], ['Adlinda', -57, 31, 'metal'], ['Heimdall', -64, 57], ['Lofn', -56, 23], ['Bran', -26, 152, 'rare'],
    ['Burr', 42, 135], ['Tindr', -2, 33, 'metal'], ['Gomul Catena', 35, 162], ['Har', -3.5, 2], ['Anarr', 42, 0], ['Hoenir', -60, 100],
  ],
  enceladus: [
    ['Damascus Sulcus', -80, 75, 'ice'], ['Baghdad Sulcus', -80, -30, 'ice'], ['Cairo Sulcus', -80, 160, 'ice'], ['Alexandria Sulcus', -75, -110, 'rare'], ['Sarandib Planitia', 5, -60],
    ['Diyar Planitia', 0, 120], ['Samarkand Sulci', 20, -40], ['Ali Baba', 55, 15], ['Aladdin', 60, 40], ['Sindbad', 67, -150, 'metal'], ['Hamah Sulci', 10, 170], ['Labtayt Sulci', 50, -100],
  ],
};
export const SIZE = { luna: [40, 22], mars: [48, 26], belt: [42, 18], europa: [32, 18], titan: [34, 18], venus: [40, 20], ganymede: [36, 18], callisto: [32, 18], enceladus: [28, 16] };
export const TERRAIN = {
  plains: { name: 'Plains', def: 1, move: 1 }, highlands: { name: 'Highlands', def: 1.3, move: 0.75 }, crater: { name: 'Crater', def: 1.15, move: 0.85 },
  canyon: { name: 'Canyon', def: 1.25, move: 0.7 }, ice: { name: 'Polar ice', def: 1.1, move: 0.8 }, sea: { name: 'Hydrocarbon sea', def: 1, move: 0.5 }, rock: { name: 'Asteroid', def: 1.2, move: 1 }, clouds: { name: 'Cloud layer', def: 0.9, move: 1.3 },
};
function terrainOf(b, name, lat, terr) {
  if (terr) return terr;
  if (b === 'belt') return 'rock'; if (b === 'venus') return 'clouds'; if (/Mare\b|Lacus/.test(name) && b === 'titan') return 'sea';
  if (Math.abs(lat) > 75 || /Planum (Boreum|Australe)/.test(name)) return 'ice';
  if (/Vall|Rupes|Fossae|Linea|Chaos/.test(name)) return 'canyon'; if (/Mons|Mountains|Massif|Terra\b|Terra |Plateau|Regio|Mensae/.test(name)) return 'highlands';
  if (/Crater|Basin|Tycho|Copernicus|Plato|Clavius|Grimaldi|Korolev|Hertzsprung|Mendeleev|Schr|Humboldt|Gagarin|Pwyll|Selk|Patera/.test(name)) return 'crater';
  return 'plains';
}
const cache = {};
// pointy-top hex grid in offset rows; x, y in hex units
export const hexXY = (c, r) => [c + (r % 2 ? 0.5 : 0), r * 0.866];
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function surface(b) {
  if (cache[b]) return cache[b]; const F = FEATURES[b]; if (!F) return null; const [Wd, Ht] = SIZE[b]; const rnd = rng([...b].reduce((t, ch) => t * 31 + ch.charCodeAt(0), 7));
  const seeds = F.map(([name, lat, lon, res, terr], k) => ({ k, name, res: res || null, lat, lon, terr, x: (lon + 180) / 360 * (Wd - 1), y: (90 - lat) / 180 * (Ht - 1) * 0.866 }));
  const cells = new Int16Array(Wd * Ht).fill(-1);
  const belt = b === 'belt';
  for (let r = 0; r < Ht; r++) for (let c = 0; c < Wd; c++) {
    const [x, y] = hexXY(c, r); let best = -1, bd = 1e9;
    for (const s of seeds) { let dx = Math.abs(x - s.x); dx = Math.min(dx, Wd - dx); const d = dx * dx + (y - s.y) * (y - s.y) * 1.3 + rnd() * 0.6; if (d < bd) { bd = d; best = s.k; } }
    if (belt && bd > 5.5 + rnd() * 3) continue; // empty space between the asteroids
    cells[r * Wd + c] = best;
  }
  const regions = seeds.map(s => ({ ...s, t: terrainOf(b, s.name, s.lat, s.terr), hexes: [], adj: new Set(), cx: 0, cy: 0 }));
  const nb = (c, r) => { const odd = r % 2; return [[c - 1, r], [c + 1, r], [c - 1 + odd, r - 1], [c + odd, r - 1], [c - 1 + odd, r + 1], [c + odd, r + 1]]; };
  for (let r = 0; r < Ht; r++) for (let c = 0; c < Wd; c++) {
    const k = cells[r * Wd + c]; if (k < 0) continue; regions[k].hexes.push(r * Wd + c);
    for (let [cc, rr] of nb(c, r)) { if (rr < 0 || rr >= Ht) continue; cc = (cc + Wd) % Wd; const o = cells[rr * Wd + cc]; if (o >= 0 && o !== k) regions[k].adj.add(o); }
  }
  for (const g of regions) { let sx = 0, sy = 0; for (const h of g.hexes) { const [x, y] = hexXY(h % Wd, Math.floor(h / Wd)); sx += x; sy += y; } const n = Math.max(1, g.hexes.length); g.cx = sx / n; g.cy = sy / n; }
  // the asteroids: short transfer hops to the nearest neighbours
  if (belt) for (const g of regions) { const near = regions.filter(o => o !== g).sort((a, c) => Math.hypot(a.cx - g.cx, a.cy - g.cy) - Math.hypot(c.cx - g.cx, c.cy - g.cy)).slice(0, 3); for (const o of near) { g.adj.add(o.k); o.adj.add(g.k); } }
  const out = { b, W: Wd, H: Ht, cells, regions: regions.map(g => ({ ...g, adj: [...g.adj] })) };
  return (cache[b] = out);
}
export const BODY_KEYS = Object.keys(FEATURES);

// worlds made during play (star colonies, other universes): registered from the save, generated from a seed
export const KIND = {};
export function registerBody(b, feats, size, kind) { if (FEATURES[b]) return; FEATURES[b] = feats; SIZE[b] = size; KIND[b] = kind; delete cache[b]; }
