// Leaders and their personalities (no DOM; runs in Node). DESIGN.md "Leaders".
// Every nation is led by a hawk, a dove, an opportunist or an isolationist. The type colours what the
// computer does: how readily it goes to war or makes peace, signs treaties, joins blocs, spends on the
// military and values deals. Leaders change: invasion rallies a nation behind a hawk, long losing wars
// wear hawks down, and democracies hold elections every four years, where war, the economy and
// stability decide who wins.
import { addNews, addLog } from './state.js';

export const LEADERS = {
  hawk:         { name: 'Hawk',         desc: 'expansionist and quick to use force; prizes strength and territory', war: 2.0, peace: 0.5, treaty: 0.8, mil: 1.4, join: 1, peaceCost: 1.5 },
  dove:         { name: 'Dove',         desc: 'seeks peace, trade and agreements; slow to fight, quick to settle', war: 0.3, peace: 2.0, treaty: 1.6, mil: 0.8, join: 1.3, peaceCost: 0.5 },
  opportunist:  { name: 'Opportunist',  desc: 'strikes where the enemy is weak or distracted; deals with anyone who pays', war: 1.1, peace: 1.0, treaty: 1.1, mil: 1.1, join: 0.8, peaceCost: 1.0 },
  isolationist: { name: 'Isolationist', desc: 'stays out of foreign quarrels and alliances; defends its own ground', war: 0.4, peace: 1.5, treaty: 0.5, mil: 1.0, join: 0.2, peaceCost: 0.8 },
};
// starting leaders where the real government is well known; others are drawn by lot
const KNOWN = { RUS: 'hawk', PRK: 'hawk', IRN: 'hawk', ISR: 'hawk', AZE: 'hawk', ERI: 'hawk', VEN: 'hawk', TUR: 'opportunist', CHN: 'opportunist', USA: 'opportunist', PAK: 'hawk', IND: 'opportunist', SAU: 'opportunist',
  CHE: 'isolationist', IRL: 'isolationist', AUT: 'isolationist', MLT: 'isolationist', BTN: 'isolationist', MNG: 'isolationist', TKM: 'isolationist', BRA: 'dove', MEX: 'dove', NZL: 'dove', CAN: 'dove', NOR: 'dove', SWE: 'dove', DEU: 'dove', JPN: 'dove', KOR: 'dove', IDN: 'dove', ZAF: 'dove', GBR: 'opportunist', FRA: 'opportunist', UKR: 'hawk', POL: 'hawk', SRB: 'hawk', HUN: 'opportunist', EGY: 'opportunist', ARM: 'dove', TWN: 'dove' };
// democracies hold elections every four years
const DEMOCRACY = new Set(['USA', 'CAN', 'MEX', 'BRA', 'ARG', 'CHL', 'COL', 'PER', 'URY', 'CRI', 'PAN', 'GBR', 'IRL', 'FRA', 'DEU', 'ITA', 'ESP', 'PRT', 'NLD', 'BEL', 'LUX', 'CHE', 'AUT', 'DNK', 'NOR', 'SWE', 'FIN', 'ISL', 'POL', 'CZE', 'SVK', 'HUN', 'ROU', 'BGR', 'GRC', 'HRV', 'SVN', 'EST', 'LVA', 'LTU', 'UKR', 'MDA', 'GEO', 'ARM', 'ISR', 'IND', 'JPN', 'KOR', 'TWN', 'IDN', 'PHL', 'MYS', 'AUS', 'NZL', 'ZAF', 'BWA', 'NAM', 'GHA', 'SEN', 'KEN', 'NGA', 'MNG', 'LKA', 'NPL', 'BTN', 'TUN', 'MLT', 'CYP', 'SRB', 'MNE', 'MKD', 'ALB', 'BIH', 'TUR', 'PAK', 'BGD']);
export const isDemocracy = (G, i) => DEMOCRACY.has(G.W.codes[i]);
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';

export function initLeaders(G) {
  const { S, W } = G;
  S.nations.forEach((n, i) => {
    if (n.lead) return; const code = W.codes[i];
    let type = KNOWN[code];
    if (!type) { const r = ((i * 2654435761) >>> 0) % 100; type = r < 15 ? 'hawk' : r < 50 ? 'dove' : r < 80 ? 'opportunist' : 'isolationist'; }
    n.lead = { type, since: 0, elect: DEMOCRACY.has(code) ? 24 * (30 + ((i * 97) % 1430)) : null }; // staggered over the first four years
  });
}
// a trait multiplier for nation i's leader
export function trait(G, i, k) { const l = G.S.nations[i]?.lead; return l ? LEADERS[l.type][k] : 1; }
export const leaderOf = (G, i) => G.S.nations[i]?.lead?.type || 'opportunist';

function change(G, i, type, why) {
  const n = G.S.nations[i]; if (!n.lead || n.lead.type === type) return false;
  const was = n.lead.type; n.lead.type = type; n.lead.since = G.S.t;
  addNews(G.S, { kind: 'politics', a: i, head: `${nm(G, i)}: ${LEADERS[type].name.toLowerCase()} takes power`, text: `${why} The new government is ${LEADERS[type].desc} (replacing a ${LEADERS[was].name.toLowerCase()}).` });
  if (i === G.S.player) addLog(G.S, 'diplo', `Your government's outlook is now: ${LEADERS[type].name}.`);
  return true;
}

// a nation invaded rallies behind a hard line
export function onAttacked(G, b, a) {
  const { S } = G; if (b === S.player || !S.nations[b].lead) return;
  const t = S.nations[b].lead.type;
  if ((t === 'dove' || t === 'isolationist') && G.rnd() < 0.3) change(G, b, 'hawk', `Invaded by ${nm(G, a)}, the nation rallies behind a war government.`);
}

// weekly: elections, war weariness
export function weeklyPolitics(G) {
  const { S, W } = G; const P = S.player;
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (!n.alive || !n.lead || i === P) continue;
    const wars = S.wars.filter(w => w[0] === i || w[1] === i);
    const longest = wars.reduce((m, w) => Math.max(m, (S.t - w[2]) / 24), 0);
    const core = W.coreProvs[i]; const lost = core.length ? core.filter(p => S.prov.o[p] !== i).length / core.length : 0;
    // war weariness: a long war going badly discredits a hawk (outside elections, by protest or palace intrigue)
    if (n.lead.type === 'hawk' && longest > 120 && lost > 0.15 && n.stab < 35 && G.rnd() < 0.08) change(G, i, 'dove', `After ${Math.round(longest)} days of war and heavy losses, the war government falls.`);
    // elections
    if (n.lead.elect != null && S.t >= n.lead.elect && (!n.gov || n.gov.regime === 'democracy')) { // juntas and autocracies hold no real vote
      n.lead.elect = S.t + 24 * 1461;
      const atWar = wars.length > 0; const growth = (S.lastDaily?.[i]?.gdp || 0) > 0;
      const mood = n.stab / 100 + (atWar && lost > 0.1 ? -0.35 : atWar ? 0.1 : 0) + (growth ? 0.05 : 0); // incumbents survive on stability and a good war
      const meddled = n.meddle && n.meddle.until > S.t ? (n.meddle.want === 'keep' ? 0.12 : -0.12) * (1 - 0.3 * (S.media?.nat[i]?.counter || 0)) : 0; // foreign interference (media.js)
      if (G.rnd() < mood + meddled) { addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)} re-elects its government`, text: `Voters in ${nm(G, i)} returned the ${LEADERS[n.lead.type].name.toLowerCase()} government for another term.` }); continue; }
      const opp = atWar && lost > 0.1 ? 'dove' : n.lead.type === 'dove' ? (G.rnd() < 0.5 ? 'opportunist' : 'hawk') : n.lead.type === 'hawk' ? 'dove' : ['dove', 'opportunist', 'isolationist', 'hawk'][Math.floor(G.rnd() * 4)];
      if (!change(G, i, opp, `${nm(G, i)} voted out its government in national elections.`)) addNews(S, { kind: 'politics', a: i, head: `New government in ${nm(G, i)}`, text: `Elections in ${nm(G, i)} brought a new government with the same outlook.` });
    }
  }
}
