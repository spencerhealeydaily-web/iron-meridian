// Technology diffusion and trade (no DOM; runs in Node). DESIGN.md "Research".
//  - Diffusion: a tech is cheaper to research when allies or trade partners already have it (−15%, −25% with 3+)
//  - Computer nations share techs with allies and sell them to trade partners every week
//  - Stealing: covert operations can target a chosen technology (spy.js)
import { TECH_BY_ID } from './data.js';
import { addNews } from './state.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const partners = (G, i) => G.S.treaties.filter(t => (t.type === 'alliance' || t.type === 'trade') && (t.a === i || t.b === i)).map(t => (t.a === i ? t.b : t.a));
export function knownBy(G, i, id) { return [...new Set(partners(G, i))].filter(j => G.S.nations[j]?.techs.includes(id)).length; }
export function techCost(G, i, id) { const t = TECH_BY_ID[id]; const k = knownBy(G, i, id); return Math.round(t.cost * (k >= 3 ? 0.75 : k ? 0.85 : 1)); }
// techs nation `from` could hand to `to`: owned by from, missing for to, prerequisites in place
export const transferable = (G, from, to) => G.S.nations[from].techs.filter(id => !G.S.nations[to].techs.includes(id) && (TECH_BY_ID[id]?.req || []).every(r => G.S.nations[to].techs.includes(r)) && id !== 'nuke1' && id !== 'nuke2');
// weekly: allies share, trade partners sell
export function weeklyTechTrade(G) {
  const { S } = G;
  for (const t of S.treaties) {
    if (t.a === S.player || t.b === S.player || G.rnd() > (t.type === 'alliance' ? 0.04 : t.type === 'trade' ? 0.015 : 0)) continue;
    const [x, y] = G.rnd() < 0.5 ? [t.a, t.b] : [t.b, t.a]; const list = transferable(G, x, y); if (!list.length) continue;
    const id = list[Math.floor(G.rnd() * list.length)]; const price = TECH_BY_ID[id].cost * 0.06;
    if (t.type === 'trade') { if (S.nations[y].money < price) continue; S.nations[y].money -= price; S.nations[x].money += price; }
    S.nations[y].techs.push(id);
    if (G.rnd() < 0.05) addNews(S, { kind: 'politics', a: x, b: y, head: `${nm(G, x)} ${t.type === 'alliance' ? 'shares' : 'sells'} ${TECH_BY_ID[id].name} with ${nm(G, y)}`, text: `A technology transfer between ${t.type === 'alliance' ? 'allies' : 'trading partners'}.` });
  }
}
