// Terrain data checks against real geography: node tests/terrain.test.mjs
import fs from 'fs';
import { buildWorld } from '../game/js/state.js';
const W = buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json', import.meta.url))));
let fails = 0; const check = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
const T = W.terrain; const P = W.provinces.slice(0, W.P); // land provinces (sea zones follow them)
const prov = (n, c) => P.find(p => p.n === n && (!c || p.c === c));
const edge = (a, b) => { const p = prov(a), q = prov(b); const e = W.edges[p.id].find(e => e.to === q.id); return e?.terr; };
const kind = (a, b) => T.kinds[edge(a, b)?.kind];
const cover = n => { const t = prov(n).t; return T.cover[t.lc.indexOf(Math.max(...t.lc))]; };

check(T && T.cover.length === 10 && T.ranges.length > 100 && T.rivers.length > 300, 'terrain tables present');
check(P.every(p => p.t && Number.isFinite(p.t.e) && p.t.lc.length === 10), 'every province has terrain');
check(P.every(p => (p.nbt || []).length === p.nb.length), 'every land border has terrain, aligned with neighbours');
check(W.edges.every(es => es.filter(e => !e.sea).every(e => e.terr)), 'movement graph carries border terrain');
// mountains where they are
for (const [a, b, rg] of [['Trentino-Alto Adige', 'Tirol', 'Alps'], ["Valais", "Valle d'Aosta", 'Alps'], ['Huesca', 'Occitanie', 'Pyrenees'], ['Sagarmatha', 'Xizang', 'Himalayas'], ['Región Metropolitana de Santiago', 'Mendoza', 'Andes']])
  check(kind(a, b) === 'mountains' && T.ranges[edge(a, b).range] === rg, `${a} – ${b}: mountains (${rg})`);
check(edge('Sagarmatha', 'Xizang').sev === 3 && edge('Sagarmatha', 'Xizang').pass > 4000, 'Himalaya crossing is severity 3 and above 4000 m');
// open plains stay open
for (const [a, b] of [['Nebraska', 'Kansas'], ['Rostov', 'Volgograd'], ['Hessen', 'Thüringen']]) check(edge(a, b).sev === 0, `${a} – ${b}: open ground`);
// rivers on the right borders, not on the wrong ones
check(T.rivers[edge('Brandenburg', 'Lubusz').river] === 'Oder', 'Brandenburg – Lubusz: Oder');
check(T.rivers[edge('Iowa', 'Illinois').river] === 'Mississippi', 'Iowa – Illinois: Mississippi');
check(edge('Bayern', 'Tirol').river === -1, 'Bayern – Tirol: no river (the Danube is far from that border)');
// cover and climate
check(cover('Amazonas') === 'jungle', 'Amazonas: jungle'); check(cover('Matruh') === 'desert', 'Matruh: desert');
check(cover('Berlin') === 'urban', 'Berlin: urban'); check(cover('Iowa') === 'farmland', 'Iowa: farmland');
check(T.climate[prov('Xizang').t.cz] === 'highland' && prov('Xizang').t.e > 4000, 'Tibet: highland above 4000 m');
check(prov('Bayern').t.e < 800 && prov('Tirol').t.e > 1300, 'Bavaria lower than Tyrol');
// named crossings
const xname = i => T.crossings[i].n;
check(T.crossings.length > 90 && T.crossings.filter(c => c.p).length > 85, `named crossings attached (${T.crossings.filter(c => c.p).length})`);
check(edge('Trentino-Alto Adige', 'Tirol').cross.map(xname).includes('Brenner Pass'), 'Brenner Pass on Trentino – Tirol');
check(edge('Uri', 'Ticino').cross.map(xname).includes('Gotthard Road Tunnel'), 'Gotthard on Uri – Ticino');
check(edge('Xizang', 'Bagmati').cross.map(xname).some(n => /Kodari|Rasuwa/.test(n)), 'Tibet – Nepal road crossings');
check(edge('Xizang', 'Sagarmatha').cross.every(i => !T.crossings[i].road), 'Everest region border has no road (Nangpa La is a footpath)');
{ const a = prov('South East', 'GBR'), b = prov('Hauts-de-France'); const e = W.edges[a.id].find(e => e.to === b.id); check(e && e.sea && T.crossings[e.fixed]?.n === 'Channel Tunnel', 'Channel Tunnel links Kent and Hauts-de-France'); }
console.log(fails ? `${fails} FAILURES` : 'ALL OK'); process.exit(fails ? 1 : 0);
