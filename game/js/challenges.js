// Challenges: short scenarios with a clear goal and a deadline, made for session pace (a couple of hours).
// Picking one on the start screen picks its nation. setup runs once when the world begins; check runs every game
// day and returns 'won', 'lost' or nothing.
import { addLog } from './state.js';
import { declareWar, transfer, atWar } from './sim.js';

const ix = (G, c) => G.W.cidx[c];
const capOf = (G, c) => G.S.nations[ix(G, c)]?.cap;
const holds = (G, p) => p != null && G.S.prov.o[p] === G.S.player;
const coreOf = (G, codes) => G.W.provinces.filter(p => p.id < G.W.P && codes.includes(p.c)).map(p => p.id);
const war = (G, a, b) => { const x = ix(G, a), y = ix(G, b); if (x != null && y != null && !atWar(G, x, y)) declareWar(G, x, y, 'as the challenge begins'); };

export const CHALLENGES = {
  taiwan: { name: 'Hold the Strait', country: 'TWN', days: 30, desc: 'China has attacked. Keep Taipei for 30 game days (about 2.5 hours).',
    setup: G => { G.S.chal.cap = capOf(G, 'TWN'); war(G, 'CHN', 'TWN'); },
    check: (G, c, d) => !holds(G, c.cap) ? 'lost' : d >= 30 ? 'won' : null,
    progress: (G, c, d) => `Day ${Math.min(30, d)} of 30 holding Taipei` },
  korea: { name: 'The 38th Parallel', country: 'KOR', days: 30, desc: 'North Korea has crossed the border. Keep Seoul for 30 game days.',
    setup: G => { G.S.chal.cap = capOf(G, 'KOR'); war(G, 'PRK', 'KOR'); },
    check: (G, c, d) => !holds(G, c.cap) ? 'lost' : d >= 30 ? 'won' : null,
    progress: (G, c, d) => `Day ${Math.min(30, d)} of 30 holding Seoul` },
  baltic: { name: 'Baltic Shield', country: 'LTU', days: 30, desc: 'Russia has invaded. Keep Vilnius for 30 game days while help arrives.',
    setup: G => { G.S.chal.cap = capOf(G, 'LTU'); war(G, 'RUS', 'LTU'); },
    check: (G, c, d) => !holds(G, c.cap) ? 'lost' : d >= 30 ? 'won' : null,
    progress: (G, c, d) => `Day ${Math.min(30, d)} of 30 holding Vilnius` },
  balkans: { name: 'Unify the Balkans', country: 'SRB', days: 60, desc: 'Bring Bosnia, Montenegro, Kosovo, North Macedonia and Albania under Belgrade within 60 game days.',
    setup: G => { G.S.chal.goal = coreOf(G, ['BIH', 'MNE', 'KOS', 'MKD', 'ALB']); },
    check: (G, c, d) => c.goal.every(p => holds(G, p)) ? 'won' : d >= 60 || !G.S.nations[G.S.player].alive ? 'lost' : null,
    progress: (G, c, d) => `${c.goal.filter(p => holds(G, p)).length} of ${c.goal.length} provinces · day ${d} of 60` },
  kuwait: { name: 'Liberate Kuwait', country: 'USA', days: 45, desc: 'Iraq has seized Kuwait. Free every Kuwaiti province within 45 game days.',
    setup: G => { const I = ix(G, 'IRQ'); G.S.chal.goal = coreOf(G, ['KWT']); for (const p of G.S.chal.goal) transfer(G, p, I); war(G, 'USA', 'IRQ'); },
    check: (G, c, d) => c.goal.every(p => G.S.prov.o[p] !== ix(G, 'IRQ')) ? 'won' : d >= 45 ? 'lost' : null,
    progress: (G, c, d) => `${c.goal.filter(p => G.S.prov.o[p] !== ix(G, 'IRQ')).length} of ${c.goal.length} provinces freed · day ${d} of 45` },
  tiger: { name: 'Celtic Tiger', country: 'IRL', days: 60, desc: 'Double Ireland\'s daily income within 60 game days. Pairs well with Fair balance.',
    setup: G => { G.S.chal.base = null; },
    check: (G, c, d) => { const f = G.S.flow?.[G.S.player]?.money ?? 0; if (c.base == null) { c.base = Math.max(0.01, f); return null; } return f >= c.base * 2 ? 'won' : d >= 60 ? 'lost' : null; },
    progress: (G, c, d) => c.base ? `Income $${(G.S.flow?.[G.S.player]?.money ?? 0).toFixed(2)}B of $${(c.base * 2).toFixed(2)}B a day · day ${d} of 60` : 'Starting…' },
};

export function startChallenge(G) {
  const id = G.S.scn?.challenge; const C = CHALLENGES[id]; if (!C) return;
  G.S.chal = { id, t0: G.S.t, state: 'on' }; C.setup(G);
  addLog(G.S, 'start', `Challenge: ${C.name}. ${C.desc}`);
}
export const chalDay = G => Math.floor((G.S.t - G.S.chal.t0) / 24);
export function challengeTick(G, ctx) {
  const c = G.S.chal; if (!c || c.state !== 'on') return; const C = CHALLENGES[c.id]; if (!C) return;
  const r = C.check(G, c, chalDay(G)); if (!r) return;
  c.state = r; c.end = G.S.t; addLog(G.S, 'start', `Challenge ${r === 'won' ? 'won' : 'lost'}: ${C.name}.`);
  ctx?.emit({ type: 'challenge', r, name: C.name });
}
export const chalProgress = G => { const c = G.S.chal; const C = c && CHALLENGES[c.id]; return C ? { name: C.name, desc: C.desc, state: c.state, text: C.progress(G, c, chalDay(G)) } : null; };
