// Unit upgrade levels (no DOM; runs in Node). DESIGN.md "Research".
// Research raises the level a unit type can reach (0..3). Each level adds +10% attack and cuts the damage the
// unit takes by 8%. New units arrive at the nation's current level; units already in the field are refitted
// for a share of their price, in friendly territory and out of battle.
import { UNITS } from './data.js';

// research that raises each class's ceiling (one level per tech owned)
export const UPGRADE_TECHS = {
  soft: ['inf2', 'inf3', 'land3'], hard: ['armor2', 'apsys', 'armor3'], air: ['jet2', 'jet3', 'jet4'], naval: ['navy2', 'navy3', 'aegis'],
};
const TYPE_TECHS = { artillery: ['arty1', 'arty2', 'arty3'], drone: ['drone2', 'ucav', 'pgm1'], sub: ['sub1', 'sub2', 'sub3'], airdef: ['ad1', 'ad2', 'md2'] };
export function maxLevel(n, t) { const list = TYPE_TECHS[t] || UPGRADE_TECHS[UNITS[t].cls] || []; return Math.min(3, list.filter(x => n.techs.includes(x)).length); }
export const lvlAtk = u => 1 + 0.1 * (u.lv || 0);
export const lvlDef = u => 1 / (1 + 0.08 * (u.lv || 0));
// price to bring one unit up to the ceiling
export function unitUpgradeCost(n, u) { const k = maxLevel(n, u.t) - (u.lv || 0); if (k <= 0) return null; const c = UNITS[u.t].cost; return { money: (c.money || 0) * 0.25 * k, steel: (c.steel || 0) * 0.2 * k, lv: k }; }
export function armyUpgrade(G, a) {
  const n = G.S.nations[a.o]; let money = 0, steel = 0, units = 0;
  for (const u of a.u) { const c = unitUpgradeCost(n, u); if (c) { money += c.money; steel += c.steel; units++; } }
  return { money, steel, units };
}
export function upgradeProblem(G, a) {
  const { S } = G; const n = S.nations[a.o]; const c = armyUpgrade(G, a); if (!c.units) return 'Every unit is at the highest level your research allows';
  const o = S.prov.o[a.loc]; if (a.loc >= G.W.P || !(o === a.o || G.allied(a.o, o))) return 'Units are refitted in your own or allied territory';
  if (G.btl?.has(a.loc)) return 'Not in the middle of a battle';
  if (n.money < c.money || n.steel < c.steel) return `Needs $${c.money.toFixed(2)}B and ${Math.ceil(c.steel)} steel`;
  return null;
}
export function upgradeArmy(G, a) {
  const why = upgradeProblem(G, a); if (why) return { ok: false, msg: why };
  const n = G.S.nations[a.o]; const c = armyUpgrade(G, a); n.money -= c.money; n.steel -= c.steel;
  for (const u of a.u) u.lv = Math.max(u.lv || 0, maxLevel(n, u.t));
  return { ok: true, msg: `${c.units} unit${c.units > 1 ? 's' : ''} refitted to the latest standard` };
}
