// Illustrated art, Call of War style: small painted pictures of buildings (three levels each) and units,
// as SVG strings. Used on construction cards, the queue, the recruit list, the unit guide, army rosters and
// (rasterised once, cached) on the map. No external files.

const S = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const ground = '<ellipse cx="32" cy="42" rx="29" ry="5" fill="#000" opacity=".28"/><path d="M4 41l28-9 28 9-28 6z" fill="#6f7a4e"/><path d="M4 41l28 6 28-6" fill="none" stroke="#4d5636" stroke-width="1"/>';
// an isometric box: x,y = front-bottom corner, w = width to the right, d = depth to the left, h = height
const box = (x, y, w, d, h, top, left, right) => {
  const r = `${x},${y} ${x + w},${y - w / 2} ${x + w},${y - w / 2 - h} ${x},${y - h}`;
  const l = `${x},${y} ${x - d},${y - d / 2} ${x - d},${y - d / 2 - h} ${x},${y - h}`;
  const t = `${x},${y - h} ${x + w},${y - w / 2 - h} ${x + w - d},${y - w / 2 - d / 2 - h} ${x - d},${y - d / 2 - h}`;
  return `<polygon points="${l}" fill="${left}"/><polygon points="${r}" fill="${right}"/><polygon points="${t}" fill="${top}"/>`;
};
const win = (x, y, n, dx, dy, c = '#ffe9a8') => Array.from({ length: n }, (_, i) => `<rect x="${x + i * dx}" y="${y + i * dy}" width="2" height="2.4" fill="${c}"/>`).join('');

const B = {
  industry: lv => ground + box(26, 40, 18, 14, 10, '#9b8f7a', '#6d6452', '#857a66') + `<path d="M26 30l4-5v3l4-5v3l4-5v3l4-2v0" fill="none" stroke="#5a5143" stroke-width="1.4"/>`
    + `<rect x="15" y="14" width="3" height="16" fill="#7a3e2a"/><rect x="15" y="14" width="3" height="2" fill="#b9b2a2"/><circle cx="17" cy="10" r="3" fill="#c9c6c0" opacity=".8"/><circle cx="20" cy="6" r="2.4" fill="#d9d6d0" opacity=".6"/>`
    + (lv >= 2 ? box(48, 41, 10, 8, 8, '#a59a83', '#71685a', '#8b806c') + `<rect x="44" y="20" width="2.6" height="14" fill="#7a3e2a"/><circle cx="45" cy="17" r="2.4" fill="#c9c6c0" opacity=".7"/>` : '')
    + (lv >= 3 ? box(12, 44, 10, 8, 7, '#b0a58e', '#756b5b', '#8f8470') + '<rect x="9" y="22" width="2.6" height="14" fill="#7a3e2a"/><circle cx="10" cy="19" r="2.4" fill="#c9c6c0" opacity=".7"/>' : '')
    + win(29, 34, 4, 3.6, -1.8),
  infra: lv => ground + `<path d="M6 41l26-8 26 8-26 6z" fill="#4a4a46"/><path d="M19 37l26 7" stroke="#e9d27a" stroke-width="1" stroke-dasharray="3 2"/>`
    + `<rect x="12" y="25" width="1.4" height="12" fill="#333"/><circle cx="12.7" cy="25" r="1.6" fill="#ffe9a8"/><rect x="50" y="25" width="1.4" height="12" fill="#333"/><circle cx="50.7" cy="25" r="1.6" fill="#ffe9a8"/>`
    + (lv >= 2 ? '<path d="M8 33l24-7 24 7" fill="none" stroke="#7b6f5e" stroke-width="2"/><path d="M14 31.5v5M22 29v5M42 29v5M50 31.5v5" stroke="#7b6f5e" stroke-width="1.4"/>' : '')
    + (lv >= 3 ? '<path d="M4 37l28-9 28 9" fill="none" stroke="#2b2b2b" stroke-width="1.2"/><path d="M8 35.6l1 1.6M14 33.8l1 1.6M20 32l1 1.6M26 30.2l1 1.6M38 30.2l-1 1.6M44 32l-1 1.6M50 33.8l-1 1.6M56 35.6l-1 1.6" stroke="#6b5136" stroke-width="1.2"/>' : ''),
  hospital: lv => ground + box(30, 41, 16, 14, 13, '#e9e6df', '#b9b6ae', '#d4d1c9') + `<rect x="35" y="23" width="6" height="6" fill="#fff"/><path d="M38 24v4M36 26h4" stroke="#d2322b" stroke-width="1.8"/>` + win(31, 37, 4, 3.6, -1.8, '#8fb7d8')
    + (lv >= 2 ? box(16, 44, 10, 8, 9, '#e9e6df', '#b4b1a9', '#cfccc4') + win(17, 41, 2, 3.6, -1.8, '#8fb7d8') : '')
    + (lv >= 3 ? box(54, 39, 6, 8, 11, '#e9e6df', '#b4b1a9', '#cfccc4') + '<path d="M50 27l6-3" stroke="#d2322b" stroke-width="1.4"/>' : ''),
  fort: lv => ground + box(32, 41, 16, 16, 7, '#9a9a92', '#6a6a64', '#82827b') + '<rect x="34" y="32" width="8" height="1.6" fill="#222"/><rect x="22" y="32" width="6" height="1.6" fill="#222"/>'
    + '<path d="M10 40q3-3 6 0q3-3 6 0" fill="#b49a6a" stroke="#7a6542" stroke-width=".8"/>'
    + (lv >= 2 ? box(50, 40, 6, 6, 14, '#8d8d86', '#5f5f59', '#77776f') + '<rect x="48" y="27" width="5" height="1.4" fill="#222"/>' : '')
    + (lv >= 3 ? '<path d="M8 36l14-4M8 38l14-4" stroke="#6b5136" stroke-width="1"/><path d="M10 33l2 2m2-3l2 2m2-3l2 2" stroke="#3b3b3b" stroke-width=".9"/>' + box(16, 44, 5, 5, 11, '#8d8d86', '#5f5f59', '#77776f') : ''),
  lab: lv => ground + box(30, 41, 15, 13, 12, '#cfd6dc', '#8d98a3', '#aab4be') + '<path d="M22 22a8 6 0 0 1 16 0z" fill="#d9dee3" stroke="#8d98a3"/><path d="M30 16v-6" stroke="#666" stroke-width="1.2"/><circle cx="30" cy="9" r="1.6" fill="#ff5a4a"/>' + win(31, 37, 4, 3.6, -1.8, '#9fe3ff')
    + (lv >= 2 ? '<path d="M48 36l6-14M54 22l-8 3" stroke="#777" stroke-width="1.2"/><ellipse cx="51" cy="24" rx="5" ry="2.4" fill="#e3e7ea" stroke="#888" transform="rotate(-25 51 24)"/>' : '')
    + (lv >= 3 ? box(16, 44, 8, 8, 8, '#cfd6dc', '#8d98a3', '#aab4be') + win(17, 41, 2, 3.6, -1.8, '#9fe3ff') : ''),
  airbase: lv => ground + '<path d="M6 40l40-12 14 4-40 12z" fill="#3e3f3c"/><path d="M14 40l34-10" stroke="#e8e2c8" stroke-width=".9" stroke-dasharray="3 2"/>'
    + box(18, 35, 10, 8, 7, '#8b8f86', '#5d6159', '#767a71') + '<path d="M10 33a6 4 0 0 1 12 0" fill="#7d8177"/>'
    + '<path d="M38 30l9-2 2 1-9 2zM42 27l2 4M44 29l4 1" stroke="#cfd3d8" stroke-width="1.6" stroke-linecap="round"/>'
    + (lv >= 2 ? '<rect x="54" y="20" width="1.4" height="12" fill="#555"/><rect x="52" y="18" width="5" height="3" fill="#9fb7c8"/>' : '')
    + (lv >= 3 ? '<path d="M26 39l9-2 2 1-9 2zM30 36l2 4" stroke="#cfd3d8" stroke-width="1.6" stroke-linecap="round"/>' + box(10, 44, 8, 6, 6, '#8b8f86', '#5d6159', '#767a71') : ''),
  port: lv => '<ellipse cx="32" cy="42" rx="29" ry="5" fill="#000" opacity=".25"/><path d="M4 41l28-9 28 9-28 6z" fill="#3e6f93"/><path d="M8 40q4-1.5 8 0t8 0" stroke="#9cc6e4" stroke-width=".8" fill="none"/>'
    + '<path d="M18 32l30-6 6 3-30 6z" fill="#8a7b62"/><path d="M22 30v-14l10 2M22 16l-6 8" stroke="#d79b2a" stroke-width="1.6"/><path d="M32 18v6" stroke="#444" stroke-width=".8"/>'
    + '<path d="M36 38l16-4 4 2-16 4z" fill="#5c6670"/><rect x="44" y="31" width="4" height="3" fill="#8a949e"/>'
    + (lv >= 2 ? box(50, 31, 6, 5, 5, '#b55d3e', '#7e4030', '#9a4f36') : '') + (lv >= 3 ? '<path d="M8 44l16-4 4 2-16 4z" fill="#59636d"/><rect x="15" y="38" width="4" height="3" fill="#8a949e"/><path d="M40 26v-10l8 2" stroke="#d79b2a" stroke-width="1.4"/>' : ''),
  silo: lv => ground + '<ellipse cx="32" cy="38" rx="11" ry="4.5" fill="#6f716b"/><ellipse cx="32" cy="36" rx="9" ry="3.6" fill="#8e908a"/><path d="M29 36V16l3-6 3 6v20z" fill="#e8e8e0"/><path d="M29 22h6" stroke="#c43c2f" stroke-width="1.4"/><path d="M29 36l-3 2M35 36l3 2" stroke="#999" stroke-width="1.4"/>'
    + (lv >= 2 ? box(52, 41, 6, 5, 6, '#8b8f86', '#5d6159', '#767a71') : '') + (lv >= 3 ? '<rect x="12" y="26" width="1.2" height="12" fill="#666"/><path d="M8 26h9" stroke="#666"/><circle cx="12.6" cy="25" r="1.4" fill="#ff5a4a"/>' : ''),
  renew: lv => ground + '<path d="M18 40l4-13M22 27l-7-6M22 27l8-1M22 27l2 9" stroke="#f1f1ee" stroke-width="1.6" stroke-linecap="round"/><circle cx="22" cy="27" r="1.2" fill="#ccc"/>'
    + '<path d="M34 40l14-4 6 2-14 4z" fill="#2b4f7a" stroke="#8fb7d8" stroke-width=".6"/><path d="M38 39l12-3.5M41 40l12-3.5" stroke="#8fb7d8" stroke-width=".4"/>'
    + (lv >= 2 ? '<path d="M44 34l3-12M47 22l-6-5M47 22l7-1M47 22l2 8" stroke="#f1f1ee" stroke-width="1.4" stroke-linecap="round"/>' : '')
    + (lv >= 3 ? '<path d="M8 44l12-3 5 2-12 3z" fill="#2b4f7a" stroke="#8fb7d8" stroke-width=".6"/><path d="M10 34l2-9M12 25l-5-4M12 25l6-1" stroke="#f1f1ee" stroke-width="1.3" stroke-linecap="round"/>' : ''),
  // works
  road: () => ground + '<path d="M8 44l20-14h8l20 14z" fill="#5a4a36"/><path d="M32 31v3M32 37v3M32 43v2" stroke="#e9d27a" stroke-width="1"/><path d="M14 28l8-10 6 4 8-12 10 14" fill="#8a8f7a" stroke="#6b705c"/>',
  tunnel: () => ground + '<path d="M6 41l10-20 10-8 14 6 10 6 8 16z" fill="#7f8670"/><path d="M24 41v-8a8 8 0 0 1 16 0v8z" fill="#1d1d1b" stroke="#c7b27a" stroke-width="1.6"/><path d="M28 45l-2-4h12l-2 4" fill="#4a4a46"/>',
  bridge: () => '<ellipse cx="32" cy="42" rx="29" ry="5" fill="#000" opacity=".25"/><path d="M4 41l28-9 28 9-28 6z" fill="#3e6f93"/><path d="M4 32h56" stroke="#6b5c48" stroke-width="3"/><path d="M10 32v9M22 32v10M42 32v10M54 32v9" stroke="#6b5c48" stroke-width="2"/><path d="M10 32q12 -12 22 0q10 -12 22 0" fill="none" stroke="#8c7a60" stroke-width="1.4"/>',
  rail: () => ground + '<path d="M4 44l56-14" stroke="#3a2c20" stroke-width="5"/><path d="M8 41l50-12.5M10 45l50-12.5" stroke="#9aa0a6" stroke-width="1"/><g stroke="#6b5136" stroke-width="1.2">' + Array.from({ length: 10 }, (_, i) => `<path d="M${8 + i * 5} ${41.5 - i * 1.25}l1 3.6"/>`).join('') + '</g><path d="M30 33h10l2-5h-12z" fill="#8a2d23"/><rect x="31" y="26" width="6" height="3" fill="#5c1d18"/>',
};
export const buildingArtSVG = (k, lv = 1) => S(64, 48, (B[k] || B.industry)(Math.max(1, Math.min(3, lv))));
// Pictures from asset packs, when present (data/art/*/manifest.json, loaded at start by loadArt): the HTML helpers
// return an <img> for them and the drawn SVG otherwise; the map asks for the image paths directly.
export const ART = { units: null, buildings: null };
export async function loadArt() {
  const get = async u => { try { const r = await fetch(u, { cache: 'no-cache' }); return r.ok ? await r.json() : null; } catch { return null; } };
  [ART.units, ART.buildings] = await Promise.all([get('data/art/units/manifest.json'), get('data/art/buildings/manifest.json')]);
}
// Mint's realistic 3D-model cut-outs (each PNG is a fixed three-quarter render of its CC0 GLB).
// Kept as source URLs so the map and roster use the same high-resolution rendered model artwork.
const MODEL_PNG = 'https://mint.gg/free-3d-models/png/';
const UNIT_3D = {
  militia: 'world-war-ii-soldier', infantry: 'world-war-ii-soldier', sof: 'world-war-ii-soldier',
  mech: 'armored-personnel-carrier', armor: 'vintage-world-war-tank',
  airdef: 'military-utility-truck',
  fighter: 'vintage-propeller-fighter-plane', bomber: 'vintage-four-engine-bomber',
  drone: 'military-surveillance-drone', swarm: 'military-surveillance-drone', loiter: 'military-surveillance-drone',
  navy: 'vintage-battleship', carrier: 'world-war-ii-aircraft-carrier', sub: 'black-military-submarine',
  engineer: 'army-cargo-truck', bridging: 'military-utility-truck', crane: 'military-utility-truck',
  ropeway: 'army-cargo-truck', heli: 'attack-helicopter'
};
const BUILDING_3D = {
  industry: 'abandoned-factory-building', infra: 'water-treatment-plant',
  hospital: 'hospital-building', fort: 'concrete-bunker',
  lab: 'hospital-building', airbase: 'airport-terminal-building',
  port: 'airport-terminal-building', silo: 'concrete-bunker', renew: 'wind-turbine'
};
export const unitImgSrc = (t, kind = 'fig') => {
  if (t === 'artillery') return 'https://tevy.dev/models/towed-howitzer/v1/preview.webp';
  const slug = UNIT_3D[t]; if (slug) return `${MODEL_PNG}${slug}.png?v=2026-12-09`;
  return ART.units?.[t] ? `data/art/units/${kind}_${t}.png` : null;
};
export const buildingImgSrc = (k, lv = 1) => {
  const slug = BUILDING_3D[k]; if (slug) return `${MODEL_PNG}${slug}.png?v=2026-12-09`;
  const key = `${k}_${Math.max(1, Math.min(3, lv))}`;
  return ART.buildings?.[key] ? `data/art/buildings/${key}.png` : ART.buildings?.[`${k}_1`] ? `data/art/buildings/${k}_1.png` : null;
};
export const buildingArt = (k, lv = 1) => { const src = buildingImgSrc(k, lv); return src ? `<img src="${src}" alt="" style="width:100%;height:100%;object-fit:contain">` : buildingArtSVG(k, lv); };

// ---- units: shaded side views, 64 x 40, outlined so they read on the map ----
const OL = 'stroke="#15140f" stroke-width=".8" stroke-linejoin="round"';
const DEFS = `<defs>
<linearGradient id="gO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a9660"/><stop offset=".55" stop-color="#5e6a3c"/><stop offset="1" stop-color="#3e4728"/></linearGradient>
<linearGradient id="gOd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d7848"/><stop offset="1" stop-color="#363e22"/></linearGradient>
<linearGradient id="gG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4ccd4"/><stop offset=".5" stop-color="#8b96a2"/><stop offset="1" stop-color="#5a646f"/></linearGradient>
<linearGradient id="gN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa5ae"/><stop offset=".6" stop-color="#66717b"/><stop offset="1" stop-color="#3f474f"/></linearGradient>
<linearGradient id="gGl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f6ff"/><stop offset="1" stop-color="#5d8fb3"/></linearGradient>
<linearGradient id="gK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6c9a3"/><stop offset="1" stop-color="#b98c62"/></linearGradient>
<radialGradient id="gF" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c0"/><stop offset=".5" stop-color="#ffb347"/><stop offset="1" stop-color="#ff6a00" stop-opacity="0"/></radialGradient>
</defs>`;
const shadow = (cx = 32, w = 26) => `<ellipse cx="${cx}" cy="37.5" rx="${w}" ry="2.4" fill="#000" opacity=".35"/>`;
// a soldier, 3/4 view: helmet, face, uniform, pack, rifle; dx shifts, sc scales, c = uniform
const man = (x, y, c = 'url(#gO)', o = {}) => {
  const k = o.k || 1; const t = (a, b) => `${x + a * k},${y + b * k}`;
  return `<g>
  <path d="M${t(-2.6, 9)} L${t(-4, 18)} L${t(-2.2, 18.4)} L${t(-0.6, 11)} L${t(0.8, 18.4)} L${t(2.8, 18)} L${t(2.2, 9)}z" fill="#3b3a2a" ${OL}/>
  <path d="M${t(-4.2, 1.6)} Q${t(0, -0.6)} ${t(4.2, 1.6)} L${t(3.6, 10)} L${t(-3.6, 10)}z" fill="${c}" ${OL}/>
  <rect x="${x - 5.6 * k}" y="${y + 2 * k}" width="${2.6 * k}" height="${6 * k}" rx="${.8 * k}" fill="#5b4b33" ${OL}/>
  <circle cx="${x + .3 * k}" cy="${y - 2.2 * k}" r="${2.5 * k}" fill="url(#gK)" ${OL}/>
  <path d="M${t(-3, -2.4)} Q${t(.3, -7.4)} ${t(3.6, -2.4)} L${t(4.2, -1.8)} L${t(-3.6, -1.8)}z" fill="${o.helm || '#4b5530'}" ${OL}/>
  ${o.gun === false ? '' : `<path d="M${t(-3, 5)} L${t(9, 2.4)}" stroke="#1b1a16" stroke-width="${1.5 * k}" stroke-linecap="round"/><path d="M${t(5, 3.3)} L${t(6.6, 6)}" stroke="#4a3520" stroke-width="${1.4 * k}"/>`}
  <path d="M${t(2.4, 3)} L${t(5.8, 4.6)}" stroke="${c}" stroke-width="${2 * k}" stroke-linecap="round"/></g>`;
};
// tracked vehicle body; c = hull gradient
const tracks = (x0 = 8, x1 = 54, y = 29) => `<path d="M${x0} ${y}h${x1 - x0}q4 0 4 4t-4 4H${x0}q-4 0-4-4t4-4z" fill="#262622" ${OL}/>` + Array.from({ length: Math.round((x1 - x0) / 7.5) + 1 }, (_, i) => `<circle cx="${x0 + i * (x1 - x0) / Math.round((x1 - x0) / 7.5)}" cy="${y + 4}" r="2.6" fill="#595a52" stroke="#1d1d1a" stroke-width=".6"/><circle cx="${x0 + i * (x1 - x0) / Math.round((x1 - x0) / 7.5)}" cy="${y + 4}" r=".8" fill="#2b2b27"/>`).join('');
const wheels = (xs, y = 33, r = 3.6) => xs.map(x => `<circle cx="${x}" cy="${y}" r="${r}" fill="#22221f" ${OL}/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="#6a6b62"/>`).join('');
const sea = '<path d="M0 34q8-2.4 16 0t16 0 16 0 16 0v6H0z" fill="#5f8fb0" opacity=".85"/><path d="M0 34q8-2.4 16 0t16 0 16 0 16 0" fill="none" stroke="#cfe6f5" stroke-width=".9"/>';
const U = {
  militia: () => shadow(32, 20) + man(22, 16, '#7b6a4e', { helm: '#5a4a33' }) + man(38, 17, '#8a7552', { helm: '#3f3a2c', k: .95 }),
  infantry: () => shadow(32, 26) + man(16, 17, 'url(#gO)', { k: .92 }) + man(44, 17, 'url(#gO)', { k: .92 }) + man(30, 15),
  mech: () => shadow() + wheels([14, 26, 38, 50], 32, 4) + `<path d="M7 30l3-10h34l11 4 3 6z" fill="url(#gO)" ${OL}/><path d="M10 20h34l5 2H12z" fill="#9aa670" opacity=".6"/><rect x="26" y="13" width="12" height="7" rx="1" fill="url(#gOd)" ${OL}/><path d="M38 15.5h15" stroke="#2c3120" stroke-width="2.2" stroke-linecap="round"/><path d="M14 24h4M20 24h4" stroke="#2c3120" stroke-width="1.2"/>`,
  armor: () => shadow() + tracks() + `<path d="M6 29l4-8h40l8 8z" fill="url(#gO)" ${OL}/><path d="M10 21h40l3 3H9z" fill="#a8b47c" opacity=".45"/><path d="M19 21l4-8h16l5 8z" fill="url(#gOd)" ${OL}/><path d="M42 15.5h20" stroke="#262b18" stroke-width="2.8" stroke-linecap="round"/><rect x="58" y="14.4" width="5" height="2.6" fill="#262b18"/><path d="M28 13v-4" stroke="#222" stroke-width=".8"/><circle cx="33" cy="13" r="1.6" fill="#3c4426" ${OL}/>`,
  artillery: () => shadow(28, 22) + wheels([20], 32, 6.5) + `<path d="M22 28L59 11" stroke="url(#gOd)" stroke-width="4.2" stroke-linecap="round"/><path d="M22 28L59 11" stroke="#15140f" stroke-width=".6" fill="none"/><path d="M14 24h16l-2 7H16z" fill="url(#gO)" ${OL}/><path d="M18 30L5 37M22 30l-8 7" stroke="#3e4728" stroke-width="2.4" stroke-linecap="round"/><rect x="18" y="19" width="8" height="5" fill="url(#gO)" ${OL}/>`,
  airdef: () => shadow() + wheels([13, 25, 37, 49], 33, 3.6) + `<path d="M7 31l3-8h42l4 8z" fill="url(#gO)" ${OL}/><rect x="18" y="16" width="16" height="7" rx="1.5" fill="url(#gOd)" ${OL}/><g transform="rotate(-38 30 18)"><rect x="28" y="6" width="22" height="3.4" rx="1.4" fill="#d9dccd" ${OL}/><rect x="28" y="10.6" width="22" height="3.4" rx="1.4" fill="#d9dccd" ${OL}/><path d="M50 6l3 1.7-3 1.7M50 10.6l3 1.7-3 1.7" fill="#c43c2f"/></g><path d="M40 17q4-6 8-2" fill="none" stroke="#c9cdbd" stroke-width="1.2"/>`,
  sof: () => shadow(32, 20) + man(24, 16, '#2c3530', { helm: '#1d221f' }) + man(40, 17, '#2c3530', { helm: '#1d221f', k: .95 }) + '<path d="M21 14h6M37 15h6" stroke="#9cd27a" stroke-width="1"/>',
  fighter: () => `<path d="M3 21l7-1.4 30-1.6 14 1.6 8 2-8 2-14 1.6-30-1.6z" fill="url(#gG)" ${OL}/><path d="M24 19l11-13h5.5l-4.4 13zM24 23.6l11 11.8h5.5l-4.4-11.8z" fill="url(#gN)" ${OL}/><path d="M7 20l-3.4-8h4.4l7 8z" fill="url(#gN)" ${OL}/><path d="M42 18.6q5-3.2 10 .6" fill="url(#gGl)" ${OL}/><circle cx="3" cy="21.6" r="3" fill="url(#gF)"/>`,
  drone: () => `<path d="M8 21h48" stroke="url(#gN)" stroke-width="2.4"/><path d="M8 21h48" stroke="#15140f" stroke-width=".5"/><path d="M18 21q14-6 28 0q-14 5-28 0z" fill="url(#gG)" ${OL}/><path d="M28 16.5l-4-7h3l6 6z" fill="url(#gN)" ${OL}/><circle cx="44" cy="21" r="2.2" fill="#2d3640" ${OL}/><path d="M14 25l3 5M50 25l-3 5" stroke="#c43c2f" stroke-width="1.4"/>`,
  swarm: () => [[10, 12], [26, 8], [42, 12], [18, 22], [34, 20], [50, 24], [26, 31]].map(([x, y]) => `<path d="M${x} ${y}h11" stroke="#59636e" stroke-width="1.2"/><path d="M${x + 3} ${y}q2.5-3 5 0z" fill="url(#gG)" ${OL}/><circle cx="${x}" cy="${y}" r="1.4" fill="#2b2b2b"/><circle cx="${x + 11}" cy="${y}" r="1.4" fill="#2b2b2b"/>`).join(''),
  loiter: () => `<path d="M8 22h40l10-2.4L48 17H8z" fill="url(#gG)" ${OL}/><path d="M24 17l6-9h3.4l-3 9zM24 22l6 9h3.4l-3-9z" fill="url(#gN)" ${OL}/><path d="M8 18l-4-5h3.4l4.6 5z" fill="url(#gN)" ${OL}/><path d="M50 17.4l8 2.2-8 2.4" fill="#c43c2f"/><circle cx="5" cy="19.6" r="3" fill="url(#gF)"/>`,
  bomber: () => `<path d="M2 21l44-3.4 14 3.4-14 3.4z" fill="url(#gG)" ${OL}/><path d="M18 20l15-15h7l-6 15zM18 22.4l15 14h7l-6-14z" fill="url(#gN)" ${OL}/><path d="M5 20l-3.4-7.4h4.4l8 7.4z" fill="url(#gN)" ${OL}/><ellipse cx="30" cy="10" rx="3" ry="1.6" fill="#3d454e" ${OL}/><ellipse cx="30" cy="32.6" rx="3" ry="1.6" fill="#3d454e" ${OL}/><path d="M50 19q4-2 7 .6" fill="url(#gGl)" ${OL}/>`,
  navy: () => sea + `<path d="M2 26h60l-6 9H8z" fill="url(#gN)" ${OL}/><path d="M4 26h56" stroke="#c9d1d8" stroke-width=".8"/><rect x="22" y="15" width="16" height="11" fill="url(#gG)" ${OL}/><rect x="26" y="9" width="7" height="6" fill="url(#gG)" ${OL}/><path d="M29.5 9V3M27 5h5" stroke="#2b2b2b" stroke-width="1"/><rect x="42" y="21" width="7" height="5" fill="url(#gG)" ${OL}/><path d="M49 23h8M10 23h8" stroke="#3a4249" stroke-width="2.2" stroke-linecap="round"/><rect x="12" y="21" width="6" height="5" fill="url(#gG)" ${OL}/>${win(23, 18, 4, 3.4, 0, '#2b3238')}`,
  carrier: () => sea + `<path d="M0 22h64l-5 13H6z" fill="url(#gN)" ${OL}/><path d="M0 22h64v3H0z" fill="#4a535b" ${OL}/><path d="M6 23.5h48" stroke="#e8e2c8" stroke-width=".6" stroke-dasharray="3 2"/><rect x="42" y="11" width="8" height="11" fill="url(#gG)" ${OL}/><path d="M46 11V5" stroke="#2b2b2b"/><path d="M10 20.6l6-.8 2 .6-6 .8zM24 20.6l6-.8 2 .6-6 .8z" fill="#cfd3d8" ${OL}/>`,
  sub: () => sea + `<path d="M2 28q30-10 60 0q-30 8-60 0z" fill="url(#gN)" ${OL}/><path d="M26 23h10l2-7H27z" fill="#4b545c" ${OL}/><path d="M30 16v-5" stroke="#2b2b2b" stroke-width="1.2"/><path d="M2 28l-2-3v6z" fill="#3b444b"/>`,
  engineer: () => shadow(32, 22) + man(22, 16, '#7a6a3a', { helm: '#d8a52a' }) + man(40, 17, '#7a6a3a', { helm: '#d8a52a', gun: false, k: .95 }) + '<path d="M44 21l8 9M50 29l4-2" stroke="#5a4a32" stroke-width="2" stroke-linecap="round"/><rect x="52" y="26" width="5" height="3" fill="#888" ' + OL + '/>',
  bridging: () => shadow() + tracks(10, 52) + `<path d="M7 29l3-6h40l5 6z" fill="url(#gO)" ${OL}/><path d="M9 22l44-7" stroke="#a08a5a" stroke-width="5" stroke-linecap="round"/><path d="M9 22l44-7" stroke="#15140f" stroke-width=".6"/><path d="M14 21l2-3M24 19.4l2-3M34 18l2-3M44 16.4l2-3" stroke="#6b5136" stroke-width="1"/>`,
  crane: () => shadow() + wheels([14, 26, 38, 48], 33, 3.6) + `<path d="M7 31l3-7h36l6 7z" fill="#c4962e" ${OL}/><rect x="10" y="18" width="10" height="6" fill="#a87d22" ${OL}/><path d="M28 24L50 4" stroke="#e0a526" stroke-width="2.6"/><path d="M28 24L50 4" stroke="#15140f" stroke-width=".5"/><path d="M50 4v15" stroke="#333" stroke-width=".8"/><rect x="47" y="19" width="6" height="3" fill="#555" ${OL}/>`,
  ropeway: () => shadow(32, 24) + `<path d="M4 7l56 15" stroke="#333" stroke-width="1.1"/><path d="M10 36V9l3-2v29M52 36V21l3-1v16" fill="#7a5a36" ${OL}/><rect x="27" y="17" width="9" height="7" rx="1" fill="#c4962e" ${OL}/><path d="M31.5 13.6v3.4" stroke="#333"/>`,
  heli: () => `<path d="M4 9h44" stroke="#333" stroke-width="1.8" stroke-linecap="round"/><path d="M26 9v4" stroke="#333" stroke-width="2"/><path d="M12 15h26q8 0 10 7v4H16q-7 0-4-11z" fill="url(#gO)" ${OL}/><path d="M38 16q6 1 8 6h-8z" fill="url(#gGl)" ${OL}/><path d="M48 21h11l3-5" stroke="url(#gOd)" stroke-width="2.8" stroke-linecap="round"/><path d="M60 13v7" stroke="#333" stroke-width="1.2"/><path d="M15 31h28M20 26v5M38 26v5" stroke="#222" stroke-width="1.4"/>`,
};
export const unitArtSVG = t => S(64, 40, DEFS + (U[t] || U.infantry)());
export const unitArt = (t, kind = 'card') => { const src = unitImgSrc(t, kind); return src ? `<img src="${src}" alt="" style="width:100%;height:100%;object-fit:cover">` : unitArtSVG(t); };
export const hasUnitArt = t => !!U[t];
