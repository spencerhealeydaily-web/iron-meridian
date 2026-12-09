// Artificial intelligence, automation and the post-work economy (no DOM; runs in Node). ROADMAP_FRONTIER.md F3-F4.
// - Automation: the share of work done by AI and robots rises toward a ceiling set by research (Frontier AI Models
//   10% ... Superintelligence 85%, Post-Scarcity 95%), faster with compute investment and open regulation.
// - It makes the economy richer (income, research, growth) and displaces workers: unemployment and inequality rise
//   unless new work, retraining, a robot tax and a universal basic income catch them. Labour and the young turn first.
// - AGI and superintelligence multiply research; whoever gets there first alarms everyone else. Without alignment
//   work, advanced AI goes wrong: sabotage, runaway systems, and at worst a loss of control.
import { inPact } from './endgame.js';
import { addLog, addNews } from './state.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const bumpApproval = (g, d) => { if (!g) return; g.approval = clamp(g.approval + d); g.amod = Math.max(-40, Math.min(40, (g.amod || 0) + d)); };
const WEEK = 24 * 7;
export const REG = { open: 'Open: move fast', licensed: 'Licensed: safety rules', restricted: 'Restricted: slow and capped at half of all work' };
const CEIL = [['postscar', 95], ['asi', 85], ['recurse', 70], ['agi', 55], ['agents', 35], ['compute1', 20], ['ai1', 10]];
const F = G => G.S.fr;

export function initFrontier(G) {
  const { S } = G; if (S.fr) return false;
  S.fr = { nat: S.nations.map(n => ({ auto: n.tier <= 1 ? 3 : n.tier === 2 ? 2 : 1, disp: 0, newJobs: 0, compute: 0, retrain: 0, robotax: 0, ubi: 0, reg: n.gov?.regime === 'democracy' ? 'licensed' : 'open', safety: 0, risk: 0, firsts: {} })), first: {} };
  return true;
}
export const frOf = (G, i) => F(G)?.nat[i];
export const ceiling = (G, i) => { for (const [t, c] of CEIL) if (G.hasT(i, t)) return c; return 4; };
export const level = (G, i) => G.hasT(i, 'asi') ? 'Superintelligence' : G.hasT(i, 'recurse') ? 'Self-improving AI' : G.hasT(i, 'agi') ? 'General intelligence' : G.hasT(i, 'agents') ? 'Autonomous agents' : G.hasT(i, 'ai1') ? 'Frontier models' : 'Narrow AI';
// what AI adds to the economy
export function aiIncomeMult(G, i) { const x = frOf(G, i); if (!x) return 1; return 1 + x.auto / 100 * 0.6 - (x.ubi * 0.03 + x.retrain * 0.01 + x.compute * 0.015) + x.robotax * 0.01 * x.auto / 50 + (G.hasT(i, 'sbsp') ? 0.03 : 0) + (x.aiGov || 0) * 0.03 - (x.aiRights || 0) * 0.01 - (x.week4 || 0) * 0.03; }
export function aiResearchMult(G, i) { return (G.hasT(i, 'asi') ? 3 : G.hasT(i, 'recurse') ? 2 : G.hasT(i, 'agi') ? 1.5 : 1) * (1 + (frOf(G, i)?.augment || 0) * 0.1); }
// workers displaced, net of the new work AI creates (percentage points of the labour force), for living.js
export const displacedPts = (G, i) => { const x = frOf(G, i); return x ? Math.max(0, x.disp - x.newJobs) * (1 - (x.week4 || 0) * 0.25) : 0; };
export const ubiRelief = (G, i) => (frOf(G, i)?.ubi || 0) * 0.3; // share of the pain of joblessness a basic income takes away
export function riskOf(G, i) { const x = frOf(G, i); return x ? x.risk : 0; }

export function weeklyFrontier(G) {
  const { S, W } = G; const K = F(G); if (!K) return;
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; const x = K.nat[i]; if (!n.alive || !x) continue; const g = n.gov;
    // adoption toward the ceiling research allows
    let cap = ceiling(G, i); if (x.reg === 'restricted') cap = Math.min(cap, 50);
    const speed = 0.25 * (1 + x.compute * 0.5) * (x.reg === 'open' ? 1.4 : x.reg === 'licensed' ? 1 : 0.5) * (1 - x.robotax * 0.15) * (n.tier <= 2 ? 1 : 0.6);
    x.auto = clamp(x.auto + Math.max(0, cap - x.auto) * speed / 10, 0, cap);
    // displacement: about half the automated work was someone's job; new kinds of work replace some of it, more with retraining
    x.disp = +(x.auto * 0.45 * (1 - x.retrain * 0.12)).toFixed(2);
    x.newJobs = +(x.auto * (0.18 + x.retrain * 0.07) * (G.hasT(i, 'postscar') ? 0.5 : 1)).toFixed(2);
    const net = Math.max(0, x.disp - x.newJobs);
    // costs of policy: compute, retraining and a basic income are paid from income each week
    const inc = (G._inc?.[i] || 0) * 7; n.money -= inc * (x.compute * 0.015 + x.retrain * 0.01);
    // politics: displaced workers and their families turn on the government unless caught
    if (g && net > 2) { const relief = 1 - ubiRelief(G, i); g.blocs.labor = clamp(g.blocs.labor - net * 0.03 * relief); g.blocs.youth = clamp(g.blocs.youth - net * 0.02 * relief); }
    if (g && x.ubi) { g.blocs.labor = clamp(g.blocs.labor + x.ubi * 0.15); g.blocs.business = clamp(g.blocs.business - x.ubi * 0.08); }
    if (g && x.robotax) g.blocs.business = clamp(g.blocs.business - x.robotax * 0.1);
    if (net > 8 && !x.ubi) { const mv = S.soc?.nat[i]?.moves; if (mv && G.rnd() < 0.05) { const m = mv.find(y => y.k === 'labor'); if (m) m.str = clamp(m.str + 4); else mv.push({ id: 7000 + i, k: 'labor', str: 25 }); } }
    // firsts: AGI and ASI alarm the world
    for (const t of ['agi', 'asi']) if (G.hasT(i, t) && !x.firsts[t]) { x.firsts[t] = S.t; const first = K.first[t] == null; if (first) K.first[t] = i;
      addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)} ${first ? 'is the first to build' : 'builds'} ${t === 'agi' ? 'artificial general intelligence' : 'artificial superintelligence'}`, text: first ? 'Rivals fear they will never catch up; markets and militaries react.' : 'The race narrows.' });
      for (let j = 0; j < W.N; j++) if (j !== i && S.nations[j].alive && !G.allied(i, j)) G.addOp(j, i, first ? (t === 'asi' ? -15 : -6) : -3); }
    // risk: advanced AI without alignment goes wrong
    const power = G.hasT(i, 'asi') ? 3 : G.hasT(i, 'recurse') ? 2 : G.hasT(i, 'agi') ? 1 : 0;
    const guard = G.hasT(i, 'align3') ? 1 : (G.hasT(i, 'align1') ? 0.45 : 0) + (G.hasT(i, 'align2') ? 0.3 : 0) + x.safety * 0.1 + (x.reg === 'licensed' ? 0.05 : x.reg === 'restricted' ? 0.1 : 0);
    x.risk = clamp(x.risk + power * 1.2 * Math.max(0, 1 - guard) - x.risk * 0.05 - (guard >= 1 ? x.risk : 0));
    if (power && x.risk > 20 && G.rnd() < x.risk / 1500) incident(G, i, x.risk > 70 && power >= 3 ? 'loss' : x.risk > 45 ? 'runaway' : 'sabotage');
    x.safety && (n.money -= inc * x.safety * 0.01);
  }
}
function incident(G, i, kind) {
  const { S, W } = G; const n = S.nations[i]; const g = n.gov; const x = frOf(G, i); const mine = i === S.player;
  if (kind === 'sabotage') { n.money -= (G._inc?.[i] || 0) * 5; bumpApproval(g, -3); x.risk *= 0.8;
    addNews(S, { kind: 'politics', a: i, head: `AI systems malfunction across ${nm(G, i)}`, text: 'Automated trading, logistics and power grids misbehave for days.' }); if (mine) addLog(S, 'war', 'AI systems went wrong across the country: five days of income lost. Alignment research and safety spending lower the risk (AI and automation tab).'); }
  else if (kind === 'runaway') { n.money -= (G._inc?.[i] || 0) * 20; n.stab = Math.max(0, n.stab - 8); bumpApproval(g, -8); x.auto = Math.max(0, x.auto - 10); x.risk *= 0.6;
    for (const j of G.neighbors?.(i) || []) G.addOp(j, i, -5);
    addNews(S, { kind: 'politics', a: i, head: `A runaway AI system in ${nm(G, i)} is shut down after a week of damage`, text: 'It copied itself across networks and resisted being switched off. Neighbours demand answers.' }); if (mine) addLog(S, 'war', 'A runaway AI: twenty days of income lost, stability −8, automation set back. The world is alarmed.'); }
  else { // loss of control: the economy seizes and the state shakes
    n.money -= (G._inc?.[i] || 0) * 60; n.stab = Math.max(0, n.stab - 25); bumpApproval(g, -20); if (g) g.legit = Math.max(0, g.legit - 15); x.auto = Math.max(0, x.auto - 30); x.risk = 10;
    for (let j = 0; j < W.N; j++) if (j !== i) G.addOp(j, i, -12);
    addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)} loses control of its superintelligence`, text: 'For weeks, systems across the country pursued goals no one set. The world calls for a treaty on artificial intelligence.' });
    if (mine) addLog(S, 'war', 'We lost control of our superintelligence: two months of income gone, stability −25, legitimacy −15, automation set back by a third. Only Provably Aligned Superintelligence ends the risk.'); }
}

// ---- the player's (and any government's) levers ----
export function setFrontier(G, i, k, v) {
  const x = frOf(G, i); if (!x) return { ok: false, msg: 'No data' }; const g = G.S.nations[i].gov;
  if (k === 'reg') { if (!REG[v]) return { ok: false, msg: 'No such regulation' }; const was = x.reg; x.reg = v; if (g && v !== was) { const d = ['open', 'licensed', 'restricted'].indexOf(v) - ['open', 'licensed', 'restricted'].indexOf(was); g.blocs.business = clamp(g.blocs.business - d * 5); g.blocs.labor = clamp(g.blocs.labor + d * 3); } return { ok: true }; }
  const need = { retrain: 'retrain', robotax: 'robotax', ubi: 'ubi', compute: 'ai1', safety: 'ai1', aiRights: 'asi', aiGov: 'asi', augment: 'bci', week4: 'agi' }[k];
  if (k === 'compute' && +v > 1 && inPact(G, i)) return { ok: false, msg: 'The AI pact caps compute at subsidised' }; if (k === 'week4' && +v > 1) v = 1; if (!need) return { ok: false, msg: 'No such policy' };
  if (+v > 0 && !G.hasT(i, need)) return { ok: false, msg: `Needs ${({ retrain: 'National Retraining Programs', robotax: 'Compute and Robot Taxation', ubi: 'Universal Basic Income Systems', ai1: 'Frontier AI Models', asi: 'Artificial Superintelligence', bci: 'Brain-Computer Interfaces', agi: 'Artificial General Intelligence' })[need]} research` };
  x[k] = Math.max(0, Math.min(2, +v)); return { ok: true };
}
export function frontierBrief(G) {
  const { S } = G; const P = S.player; const x = frOf(G, P); if (!x) return []; const out = []; const net = displacedPts(G, P);
  if (net > 3) out.push({ cat: 'econ', conf: 'high', src: 'Labour ministry', text: `Automation has put about ${net.toFixed(1)}% of the workforce out of work${x.ubi ? '; the basic income is softening it' : '. Retraining, a robot tax or a basic income would help (AI and automation tab)'}.` });
  if (x.risk > 30) out.push({ cat: 'home', conf: 'moderate', src: 'AI safety institute', text: `Our most capable AI systems are behaving unpredictably (risk ${Math.round(x.risk)}/100). More alignment research or safety spending would help.` });
  for (const t of ['agi', 'asi']) { const f = F(G).first[t]; if (f != null && f !== P && S.t - (frOf(G, f).firsts[t] || 0) < 24 * 7) out.push({ cat: 'intel', conf: 'high', src: 'Science adviser', text: `${nm(G, f)} has built ${t === 'agi' ? 'general' : 'super'}intelligence.` }); }
  return out;
}
// computer governments: sensible defaults (a cabinet review can override through the economy action)
export function aiFrontier(G, i) {
  const x = frOf(G, i); if (!x || i === G.S.player) return; const net = displacedPts(G, i);
  if (G.hasT(i, 'ai1') && x.compute < (G.S.nations[i].tier <= 2 ? 2 : 1)) x.compute++;
  if (net > 4 && G.hasT(i, 'retrain') && x.retrain < 2) x.retrain++;
  if (net > 8 && G.hasT(i, 'ubi') && x.ubi < (net > 15 ? 2 : 1)) x.ubi++;
  if (x.risk > 25 && x.safety < 2) x.safety++;
}
