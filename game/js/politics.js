import {mandateReview,electionResult} from './stateBusiness.js';
// Internal politics (no DOM; runs in Node). DESIGN.md "Home front".
//  - Stability moves toward a target built from welfare spending, research perks, wars, war weariness,
//    sanctions, blockade, cyber damage, occupied homeland, debt, fallout and protests (see stabParts)
//  - War weariness grows while at war (faster with losses and occupied homeland) and fades in peace
//  - Low stability brings protests in the largest cities (output there falls), then riots (GDP shrinks)
//  - Democracies (the player too) hold elections every four years; losing one costs stability and research
//  - Unstable autocracies face coups: a new leader takes power; for the player, the army is purged
import { terrorStab } from './terror.js';
import { livingStab } from './living.js';
import { addLog, addNews } from './state.js';
import { techFx } from './data.js';
import { LEADERS } from './personality.js';
import { crimeStab } from './crime.js';
import { migrationStab } from './migration.js';
import { societyStab, protestDamp } from './society.js';
import { wearSupport, meddleShift } from './media.js';
import { stabBonus, protestMult, wearMult, holdsElections, regimeOf, coupRisk, gov, publicApproval } from './government.js';
import { winterStab } from './nuclear.js';
import { devEffects } from './devpath.js';
import { refugeeStrain } from './pop.js';
import { eventStab } from './events.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
let emitFn = null; export function setPoliticsEmitter(f) { emitFn = f; }
const prot = S => (S.prot ||= {}); // province -> { until, riot }
export const protestIn = (S, p) => { const x = S.prot?.[p]; return x && x.until > S.t ? x : null; };

// the parts of the stability target, for the simulation and the Nation tab
export function stabParts(G, i, ctx = {}) {
  const { S, W } = G; const n = S.nations[i]; const b = n.budget; const has = t => n.techs.includes(t);
  const core = W.coreProvs[i]; const occ = core.length ? core.filter(p => S.prov.o[p] !== i).length / core.length : 0;
  const nProt = core.filter(p => protestIn(S, p)).length;
  const parts = [
    ['Base', 42], ['Welfare spending', Math.round(b.wel * 160)],
    ['Research perks', (has('cyber1') ? 5 : 0) + (has('med3') ? 5 : 0) + techFx(n, 'stab')],
    ['Wars', -4 * (ctx.wars ?? 0)], ['War weariness', -Math.round((n.ww || 0) * 0.3)],
    ['Sanctions', -3 * (ctx.sanc ?? 0) - (ctx.unSanc ? 8 : 0)], ['Blockade', -Math.round((S.blk?.[i] || 0) * 12)],
    ['Occupied homeland', -Math.round(occ * 40)], ['Debt crisis', n.money < 0 ? -15 : 0], ['Protests', -Math.min(12, nProt * 3)],
    ['Election mandate', n.mandate > S.t ? 6 : n.lameDuck > S.t ? -6 : 0],
    ['Nuclear winter', winterStab(G)],
    ['Energy shortage', -Math.round((n.short || 0) * 10)],
    ['Refugees', refugeeStrain(G, i).stab], ['World events', eventStab(G, i)],
    ['Default', n.defaulted > S.t ? -10 : 0], ['IMF austerity', n.imf?.until > S.t ? -4 : 0],
    ['Resource economy', devEffects(G, i, { wars: 0, trades: 0, coastal: 0 }).stab],
    ['Government', stabBonus(G, i)], ['Crime and drugs', crimeStab(G, i)], ['Migration', migrationStab(G, i)], ['Laws and society', societyStab(G, i)], ['Terror attacks', terrorStab(G, i)], ['Cost of living and jobs', livingStab(G, i)], // legitimacy, and how well the Interior ministry runs things
  ].filter(([, v]) => v);
  return { parts, target: Math.max(5, Math.min(100, parts.reduce((t, [, v]) => t + v, 0))) };
}

// daily, per nation (called from the economy step): war weariness and protests
export function homeFront(G, i, wars) {
  const { S, W } = G; const n = S.nations[i]; if (!n.alive) return;
  const core = W.coreProvs[i]; const occ = core.length ? core.filter(p => S.prov.o[p] !== i).length / core.length : 0;
  const lost = n._lostToday || 0; n._lostToday = 0;
  n._lostWeek = (n._lostWeek || 0) + lost;
  if (wars) n.ww = Math.min(100, (n.ww || 0) + (0.12 + lost * 0.08 + occ * 0.6) * wearMult(G, i) * wearSupport(G, i)); // a war the public doesn't back wears faster
  else n.ww = Math.max(0, (n.ww || 0) - 0.6);
  // protests in the biggest cities when stability is low
  if (n.stab < 35 && G.rnd() < (35 - n.stab) / 60 * protestMult(G, i) * protestDamp(G, i)) {
    const cand = core.filter(p => S.prov.o[p] === i && !protestIn(S, p)).sort((a, b) => S.prov.pop[b] - S.prov.pop[a]).slice(0, 6);
    if (cand.length) {
      const p = cand[Math.floor(G.rnd() * cand.length)]; const riot = n.stab < 20;
      prot(S)[p] = { until: S.t + 24 * (riot ? 10 : 6), riot };
      const msg = `${riot ? 'Riots' : 'Protests'} in ${W.provinces[p].n} (${nm(G, i)})${n.ww > 40 ? ' against the war' : ''}.`;
      if (i === S.player) { addLog(S, 'war', msg + ' Output there falls until they end; raise welfare spending or end wars to calm the country.', { p }); emitFn?.(G, { type: 'protest', p, riot }); }
      else if (riot || G.rnd() < 0.2) addNews(S, { kind: 'politics', a: i, head: `${riot ? 'Riots' : 'Mass protests'} in ${nm(G, i)}`, text: msg });
    }
  }
  for (const p of core) { const x = protestIn(S, p); if (x?.riot) S.prov.gdp[p] *= 0.995; }
}
// a movement or crisis brings people onto the streets in one of the nation's biggest cities
export function startProtest(G, i, riot) {
  const { S, W } = G; const cand = W.coreProvs[i].filter(p => S.prov.o[p] === i && !protestIn(S, p)).sort((a, b) => S.prov.pop[b] - S.prov.pop[a]).slice(0, 5); if (!cand.length) return;
  const p = cand[Math.floor(G.rnd() * cand.length)]; prot(S)[p] = { until: S.t + 24 * (riot ? 10 : 6), riot: !!riot };
  if (i === S.player) { addLog(S, 'war', `${riot ? 'Riots' : 'Protests'} in ${W.provinces[p].n}.`, { p }); emitFn?.(G, { type: 'protest', p, riot }); }
}
// output factor for a province with protests
export const protestFactor = (S, p) => { const x = protestIn(S, p); return x ? (x.riot ? 0.5 : 0.7) : 1; };

// approval for the player's next election, 0..1
export function approval(G, i) {
  const { S } = G; const n = S.nations[i]; const d = S.lastDaily?.[i];
  const wars = S.wars.filter(w => w[0] === i || w[1] === i).length;
  const base = gov(G, i) ? publicApproval(G, i) / 100 : 0.15 + n.stab / 100 * 0.7 - (n.ww || 0) / 250 + (wars ? 0.03 : 0) + (n.money > 0 ? 0.04 : -0.1);
  return Math.max(0.05, Math.min(0.95, base + (regimeOf(G, i) === 'hybrid' ? 0.3 : 0))); // a managed election is hard to lose
}

// weekly: the player's elections, and coups in unstable autocracies (computer elections live in personality.js)
export function weeklyHomeFront(G) {
  const { S, W } = G; const P = S.player; const n = S.nations[P];
  if (n.alive && holdsElections(G, P) && n.lead?.elect != null && S.t >= n.lead.elect) {
    mandateReview(G);
    n.lead.elect = S.t + 24 * 1461; const a = Math.max(0.03, Math.min(0.97, approval(G, P) + meddleShift(G, P))); const won = G.rnd() < a;
    if (won) { n.mandate = S.t + 24 * 180; addLog(S, 'diplo', `Election: your government wins re-election (${Math.round(a * 100)}% approval going in). A fresh mandate steadies the country.`); }
    else { n.stab = Math.max(0, n.stab - 15); n.lameDuck = S.t + 24 * 180; addLog(S, 'war', `Election: your government lost its majority (${Math.round(a * 100)}% approval). A hostile parliament cuts research and the country is restless for six months.`); }
    addNews(S, { kind: 'politics', a: P, head: won ? `${nm(G, P)} re-elects its government` : `${nm(G, P)}'s government loses its majority`, text: `Approval before the vote: ${Math.round(a * 100)}%.` });
    electionResult(G,won);
    emitFn?.(G, { type: 'election', won });
  }
  for (let i = 0; i < W.N; i++) {
    const m = S.nations[i]; if (!m.alive) continue;
    const losing = S.wars.some(w => (w[0] === i || w[1] === i)) && (m.ww || 0) > 40;
    const risk = m.gov ? coupRisk(G, i) * (losing ? 1.5 : 1) : (regimeOf(G, i) === 'democracy' || m.stab >= 20 ? 0 : losing ? 0.06 : 0.03); // officers and agencies who have turned
    if (G.rnd() > risk) continue;
    coup(G, i);
  }
}
export function coup(G, i) {
  const { S } = G; const m = S.nations[i]; const was = m.lead?.type;
  const type = was === 'hawk' ? (G.rnd() < 0.5 ? 'opportunist' : 'dove') : 'hawk';
  if (m.lead) { m.lead.type = type; m.lead.since = S.t; }
  m.stab = 40; m.ww = (m.ww || 0) * 0.5;
  if (m.gov) { if (i !== S.player) m.gov.regime = 'junta'; for (const k of ['military', 'security']) m.gov.blocs[k] = Math.max(m.gov.blocs[k], 55); }
  if (i === S.player) {
    let purged = 0; for (const a of S.armies) if (a.o === i) { const keep = a.u.filter(() => G.rnd() > 0.2); purged += a.u.length - keep.length; a.u = keep; }
    S.armies = S.armies.filter(a => a.u.length); m.money *= 0.9;
    addLog(S, 'war', `Coup attempt! Officers moved against the government. It survived, but ${purged} units were purged and the treasury was looted.`);
    emitFn?.(G, { type: 'coup', i });
  }
  addNews(S, { kind: 'politics', a: i, head: `Coup in ${nm(G, i)}`, text: i === S.player ? `A coup attempt in ${nm(G, i)} failed, but the army was purged.` : `The military has seized power in ${nm(G, i)}. The new junta is ${LEADERS[type].desc}.` });
}
// called when a nation loses units (war weariness grows with losses)
export function noteLosses(S, o, k) { const n = S.nations[o]; if (n) n._lostToday = (n._lostToday || 0) + k; }
