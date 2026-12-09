// Real-world news in the game (no DOM; runs in Node). DESIGN.md "Real-world news".
// A real headline arrives as an item with a few effects from a fixed vocabulary. Each effect is checked against
// the game world as it is now (the game may have diverged from reality) and applied, skipped with a reason, or,
// when it touches the player's own nation, held for the player to accept or decline.
//
// item: { id, date: 'YYYY-MM-DD', headline, summary, source, url, events: [effect, ...] }
// effect kinds (nations are ISO3 codes as in world.json):
//   tension   { a, b, d }        opinion between a and b moves by d (-40..+40), both ways
//   stability { n, d }           stability changes by d (-15..+10)
//   economy   { n, pct, days }   output changes by pct % (-10..+5) for days (7..365)
//   disaster  { n, kind, place } quake | hurricane | flood | drought | wildfire, optionally in a named province
//   sanction  { a, b }           a sanctions b
//   treaty    { a, b, type }     trade | nap | alliance
//   war       { a, b }           a goes to war with b
//   peace     { a, b }           a and b make peace
//   leader    { n, type? }       a new government (hawk | dove | opportunist | isolationist)
//   price     { good, pct }      world price of oil | steel | uranium moves by pct % (-50..+80)
//   note      {}                 news only
import { addNews, addLog } from './state.js';
import { atWar, declareWar, makePeace, addTreaty, hasTreaty, sanction, addOp, allied } from './sim.js';
import { OIL } from './data.js';
import { newsAttack } from './terror.js';

export const KINDS = ['tension', 'stability', 'economy', 'disaster', 'sanction', 'treaty', 'war', 'peace', 'leader', 'price', 'overdose', 'surge', 'strike', 'inflation', 'attack', 'note'];
const LEAD_TYPES = ['hawk', 'dove', 'opportunist', 'isolationist'];
const DIS = { quake: 'Earthquake', hurricane: 'Hurricane', flood: 'Floods', drought: 'Drought', wildfire: 'Wildfires' };
const clamp = (x, a, b) => Math.max(a, Math.min(b, Number.isFinite(+x) ? +x : 0));
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
export const realState = G => (G.S.real ||= { on: true, mine: 'ask', seen: [], pending: [], applied: 0 });

const idx = (G, c) => { const i = G.W.cidx[String(c || '').toUpperCase()]; return i != null && G.S.nations[i]?.alive ? i : null; };
// the nations an effect touches
const who = (G, e) => [e.a, e.b, e.n].map(c => idx(G, c)).filter(i => i != null);

// a plain description of an effect, for news text and the player's decision
export function describe(G, e) {
  const N = c => { const i = idx(G, c); return i == null ? String(c) : nm(G, i); };
  switch (e.k) {
    case 'tension': return `${N(e.a)} and ${N(e.b)} ${e.d < 0 ? 'grow apart' : 'grow closer'} (opinion ${e.d > 0 ? '+' : ''}${Math.round(clamp(e.d, -40, 40))})`;
    case 'stability': return `stability in ${N(e.n)} ${e.d < 0 ? 'falls' : 'rises'} by ${Math.abs(Math.round(clamp(e.d, -15, 10)))}`;
    case 'economy': return `${N(e.n)}'s economy ${e.pct < 0 ? 'loses' : 'gains'} ${Math.abs(clamp(e.pct, -10, 5)).toFixed(1)}% of output for ${Math.round(clamp(e.days || 30, 7, 365))} days`;
    case 'disaster': return `${(DIS[e.kind] || 'Disaster').toLowerCase()} in ${e.place ? e.place + ', ' : ''}${N(e.n)}`;
    case 'sanction': return `${N(e.a)} sanctions ${N(e.b)}`;
    case 'treaty': return `${N(e.a)} and ${N(e.b)} sign ${e.type === 'alliance' ? 'an alliance' : e.type === 'nap' ? 'a non-aggression pact' : 'a trade agreement'}`;
    case 'war': return `${N(e.a)} goes to war with ${N(e.b)}`;
    case 'peace': return `${N(e.a)} and ${N(e.b)} make peace`;
    case 'leader': return `a new government in ${N(e.n)}`;
    case 'price': return `the world price of ${e.good} moves ${e.pct > 0 ? 'up' : 'down'} ${Math.abs(Math.round(clamp(e.pct, -50, 80)))}%`;
    case 'overdose': return `overdose deaths in ${N(e.n)} rise ${Math.round(clamp(e.pct, 5, 100))}% for three months`;
    case 'surge': return `${Math.round(clamp(e.people, 1000, 500000)).toLocaleString()} people cross into ${N(e.n)} irregularly`;
    case 'strike': return `a general strike in ${N(e.n)} for ${Math.round(clamp(e.weeks, 1, 6))} week(s)`;
    case 'inflation': return `inflation in ${N(e.n)} ${e.d < 0 ? 'falls' : 'rises'} ${Math.abs(clamp(e.d, -5, 20)).toFixed(1)} points`;
    case 'attack': return `a ${['small', 'major', 'mass'].includes(e.size) ? e.size : 'major'} terror attack in ${N(e.n)}`;
    default: return 'news only';
  }
}

// does this effect still make sense in the game world? returns null if fine, else the reason it is skipped
export function problem(G, e) {
  if (!KINDS.includes(e.k)) return 'unknown kind of effect';
  const two = ['tension', 'sanction', 'treaty', 'war', 'peace'].includes(e.k), one = ['stability', 'economy', 'disaster', 'leader', 'overdose', 'surge', 'strike', 'inflation', 'attack'].includes(e.k);
  const a = idx(G, e.a), b = idx(G, e.b), n = idx(G, e.n);
  if (two && (a == null || b == null)) return 'one of these nations no longer exists in this world';
  if (two && a === b) return 'the same nation twice';
  if (one && n == null) return 'that nation no longer exists in this world';
  if (e.k === 'war' && atWar(G, a, b)) return 'already at war in this world';
  if (e.k === 'peace' && !atWar(G, a, b)) return 'not at war in this world';
  if (e.k === 'treaty' && (!['trade', 'nap', 'alliance'].includes(e.type) || hasTreaty(G, a, b, e.type) || atWar(G, a, b))) return hasTreaty(G, a, b, e.type) ? 'that treaty already exists in this world' : atWar(G, a, b) ? 'they are at war in this world' : 'unknown treaty';
  if (e.k === 'sanction' && (G.S.sanctions || []).some(s => s[0] === a && s[1] === b)) return 'already in force in this world';
  if (e.k === 'price' && !['oil', 'steel', 'uranium'].includes(e.good)) return 'unknown good';
  if (e.k === 'disaster' && !DIS[e.kind]) return 'unknown kind of disaster';
  return null;
}

// apply one effect (assumed checked)
function apply(G, e) {
  const { S, W } = G; const a = idx(G, e.a), b = idx(G, e.b), n = idx(G, e.n);
  switch (e.k) {
    case 'tension': { const d = Math.round(clamp(e.d, -40, 40)); addOp(G, a, b, d); addOp(G, b, a, d); break; }
    case 'stability': S.nations[n].stab = clamp(S.nations[n].stab + clamp(e.d, -15, 10), 0, 100); break;
    case 'economy': { const E = (S.ev ||= { dis: [] }); (E.real ||= []).push({ i: n, loss: -clamp(e.pct, -10, 5) / 100, until: S.t + 24 * Math.round(clamp(e.days || 30, 7, 365)) }); break; }
    case 'disaster': {
      const mine = W.coreProvs[n].filter(p => S.prov.o[p] === n); if (!mine.length) break;
      const want = String(e.place || '').toLowerCase(); let p = want ? mine.find(q => W.provinces[q].n.toLowerCase() === want || (W.provinces[q].city || '').toLowerCase() === want) : null;
      if (p == null) p = mine.reduce((x, q) => S.prov.pop[q] > S.prov.pop[x] ? q : x, mine[0]);
      const sev = 0.5; S.prov.gdp[p] *= 1 - 0.15 * sev; S.prov.pop[p] -= Math.round(S.prov.pop[p] * (e.kind === 'quake' ? 0.002 : 0.0004) * sev);
      (S.ev ||= { dis: [] }).dis.push({ i: n, p, kind: e.kind, until: S.t + 24 * 30 });
      if (n === S.player) addLog(S, 'war', `${DIS[e.kind]} in ${W.provinces[p].n}, as in the real world: output there falls and stability will suffer for a month.`, { p });
      break;
    }
    case 'sanction': sanction(G, a, b); break;
    case 'treaty': addTreaty(G, a, b, e.type); break;
    case 'war': declareWar(G, a, b, 'real-world events'); break;
    case 'peace': makePeace(G, a, b); break;
    case 'leader': { const L = S.nations[n].lead || {}; S.nations[n].lead = { ...L, type: LEAD_TYPES.includes(e.type) ? e.type : LEAD_TYPES[Math.floor(G.rnd() * 4)], since: S.t }; S.nations[n].stab = clamp(S.nations[n].stab - 3, 0, 100); break; }
    case 'overdose': { const c = S.crime?.nat?.[n]; if (c) c.odBoost = { m: 1 + clamp(e.pct, 5, 100) / 100, until: S.t + 24 * 90 }; break; }
    case 'surge': { const m = S.migr?.nat?.[n]; if (m) { const k = Math.round(clamp(e.people, 1000, 500000)); const pop = W.coreProvs[n].reduce((t, p) => t + (S.prov.o[p] === n ? S.prov.pop[p] : 0), 0) || 1; m.irr = (m.irr || 0) + k; m.mood = +(m.mood + Math.min(3, k / pop * 3000)).toFixed(2); } break; }
    case 'strike': { const x = S.econ?.nat?.[n]; if (x) x.strike = Math.max(x.strike || 0, S.t + 24 * 7 * Math.round(clamp(e.weeks, 1, 6))); break; }
    case 'inflation': { const x = S.econ?.nat?.[n]; if (x) x.infl = Math.max(-2, x.infl + clamp(e.d, -5, 20)); break; }
    case 'attack': newsAttack(G, n, ['small', 'major', 'mass'].includes(e.size) ? e.size : 'major'); break;
    case 'price': { if (S.mkt?.p?.[e.good] != null) S.mkt.p[e.good] *= 1 + clamp(e.pct, -50, 80) / 100; break; }
  }
}

// bring one real-world item into the game. Effects touching the player wait for a decision unless the player said otherwise.
export function applyRealItem(G, item) {
  const { S } = G; const R = realState(G); const out = { applied: [], skipped: [], pending: [], ripples: [] };
  if (!item || !item.id || R.seen.includes(item.id)) return null;
  R.seen.push(item.id); if (R.seen.length > 600) R.seen.splice(0, R.seen.length - 600);
  for (const e of (item.events || []).slice(0, 6)) {
    if (!e || e.k === 'note') continue;
    const why = problem(G, e); if (why) { out.skipped.push(`${describe(G, e)}: ${why}`); continue; }
    if (who(G, e).includes(S.player)) {
      if (R.mine === 'never') { out.skipped.push(`${describe(G, e)}: you chose to keep your own nation out of real-world events`); continue; }
      if (R.mine === 'ask') { R.pending.push({ id: item.id + ':' + out.pending.length, item: { id: item.id, headline: item.headline, source: item.source, url: item.url }, e, t: S.t }); out.pending.push(describe(G, e)); continue; }
    }
    apply(G, e); out.applied.push(describe(G, e)); out.ripples.push(...ripple(G, e, R));
  }
  if (R.pending.length > 20) R.pending.splice(0, R.pending.length - 20);
  R.applied++;
  const first = (item.events || []).flatMap(e => who(G, e))[0];
  const effects = (out.applied.length ? ` In this world: ${out.applied.join('; ')}.` : out.skipped.length && !out.pending.length ? ' This world has gone its own way, so nothing changes here.' : '') + (out.ripples.length ? ` Knock-on effects: ${out.ripples.join('; ')}.` : '');
  addNews(S, { kind: 'real', a: first, head: String(item.headline || 'Real-world news').slice(0, 160), text: `${String(item.summary || '').slice(0, 300)}${effects}${out.pending.length ? ' It involves your nation: your decision is waiting in World news.' : ''}`.trim(), src: String(item.source || '').slice(0, 60), url: /^https:\/\//.test(item.url || '') ? item.url : '', date: item.date || '' });
  if (out.pending.length) addLog(S, 'diplo', `Real-world news involves us: "${String(item.headline).slice(0, 100)}". Decide in World news whether it happens in this world.`);
  return out;
}

// ---- knock-on effects ----
// A real event rarely stays between the countries named. After each direct effect, the ripple spreads:
//  - allies take sides (tension and war), trade partners feel sanctions and shocks, neighbours feel wars,
//    disasters and unrest; oil exporters gain and importers lose when the oil price moves; wars between
//    oil producers lift the price. Ripples are smaller than the event, and the player's own nation is
//    only touched by a ripple when the player lets real-world news affect it ('auto').
const allies = (G, i) => G.S.treaties.filter(t => t.type === 'alliance' && (t.a === i || t.b === i)).map(t => t.a === i ? t.b : t.a).filter(j => G.S.nations[j]?.alive);
const partners = (G, i) => G.S.treaties.filter(t => t.type === 'trade' && (t.a === i || t.b === i)).map(t => t.a === i ? t.b : t.a).filter(j => G.S.nations[j]?.alive);
const neighbours = (G, i) => { const { W, S } = G; const set = new Set(); for (const p of W.coreProvs[i]) { if (S.prov.o[p] !== i) continue; for (const q of W.provinces[p].nb) { const j = S.prov.o[q]; if (j != null && j !== i && S.nations[j]?.alive) set.add(j); } } return [...set]; };
const oilOf = (G, i) => OIL[G.W.codes[i]] || 0;
const shock = (G, i, pct, days) => { const E = (G.S.ev ||= { dis: [] }); (E.real ||= []).push({ i, loss: -pct / 100, until: G.S.t + 24 * days }); };
function ripple(G, e, R) {
  const { S } = G; const a = idx(G, e.a), b = idx(G, e.b), n = idx(G, e.n); const out = []; const N = i => nm(G, i);
  const touch = i => i !== S.player || R.mine === 'auto'; // ripples spare the player unless real news may change their nation
  const stab = (i, d) => { if (!touch(i)) return; S.nations[i].stab = clamp(S.nations[i].stab + d, 0, 100); };
  const opn = (x, y, d) => { if (!touch(x)) return; addOp(G, x, y, Math.round(d)); };
  switch (e.k) {
    case 'tension': { const d = clamp(e.d, -40, 40); if (Math.abs(d) < 8) break; const ka = allies(G, a), kb = allies(G, b);
      for (const j of ka) if (j !== b) opn(j, b, d * 0.35); for (const j of kb) if (j !== a) opn(j, a, d * 0.35);
      if (ka.length + kb.length) out.push(`their allies ${d < 0 ? 'cool toward the other side' : 'warm to it too'} (${[...ka, ...kb].slice(0, 4).map(N).join(', ')}${ka.length + kb.length > 4 ? '…' : ''})`); break; }
    case 'sanction': { shock(G, b, -2, 120); const tp = partners(G, b).filter(j => j !== a && touch(j)); for (const j of tp) shock(G, j, -0.6, 90); if (touch(a)) shock(G, a, -0.3, 90);
      for (const j of allies(G, a)) if (j !== b) opn(b, j, -6);
      out.push(`${N(b)} loses 2% of output for four months; ${tp.length ? `its trade partners (${tp.slice(0, 3).map(N).join(', ')}${tp.length > 3 ? '…' : ''}) lose 0.6%` : 'few partners feel it'}; ${N(a)} pays 0.3% too`); break; }
    case 'war': { const nb = [...new Set([...neighbours(G, a), ...neighbours(G, b)])].filter(j => j !== a && j !== b);
      for (const j of nb) { stab(j, -2); if (touch(j)) shock(G, j, -1, 60); }
      for (const j of [...partners(G, a), ...partners(G, b)]) if (touch(j)) shock(G, j, -0.5, 60);
      for (const j of allies(G, b)) if (j !== a) opn(j, a, -15); for (const j of allies(G, a)) if (j !== b) opn(j, b, -10);
      const oil = oilOf(G, a) + oilOf(G, b); if (oil >= 5 && S.mkt?.p?.oil != null) { S.mkt.p.oil *= 1 + Math.min(0.25, oil / 60); out.push(`oil jumps ${Math.round(Math.min(25, oil * 100 / 60))}%: both are producers`); }
      out.push(`neighbours (${nb.slice(0, 4).map(N).join(', ')}${nb.length > 4 ? '…' : ''}) lose 1% of output and some stability; allies line up`); break; }
    case 'peace': { const nb = [...new Set([...neighbours(G, a), ...neighbours(G, b)])].filter(j => j !== a && j !== b); for (const j of nb) stab(j, 1);
      if (oilOf(G, a) + oilOf(G, b) >= 5 && S.mkt?.p?.oil != null) { S.mkt.p.oil *= 0.94; out.push('oil eases 6%'); }
      for (const j of [...partners(G, a), ...partners(G, b)]) if (touch(j)) shock(G, j, 0.4, 90);
      out.push('neighbours breathe easier and trade picks up'); break; }
    case 'economy': { const pct = clamp(e.pct, -10, 5); if (Math.abs(pct) < 1.5) break; const days = Math.round(clamp(e.days || 30, 7, 365));
      const tp = partners(G, n).filter(touch), nb = neighbours(G, n).filter(j => touch(j) && !tp.includes(j));
      for (const j of tp) shock(G, j, pct * 0.25, days); for (const j of nb) shock(G, j, pct * 0.12, days);
      if (tp.length + nb.length) out.push(`it spills over to trade partners (${(pct * 0.25).toFixed(1)}%) and neighbours (${(pct * 0.12).toFixed(1)}%)`); break; }
    case 'disaster': { const nb = neighbours(G, n).filter(touch); for (const j of nb) { shock(G, j, -0.3, 30); if (S.op[j * G.W.N + n] > 20) opn(n, j, 4); }
      if (oilOf(G, n) >= 6 && S.mkt?.p?.oil != null) { S.mkt.p.oil *= 1.05; out.push('oil output is disrupted: +5%'); }
      out.push('supply chains next door are disrupted; friends send help'); break; }
    case 'stability': { const d = clamp(e.d, -15, 10); if (d > -6) break; for (const j of neighbours(G, n)) stab(j, -1); out.push('unrest worries the neighbours'); break; }
    case 'leader': { const t = S.nations[n].lead?.type; const nb = neighbours(G, n);
      if (t === 'hawk') for (const j of nb) opn(j, n, -6); if (t === 'dove') for (const j of nb) opn(j, n, 5);
      if (t === 'hawk' || t === 'dove') out.push(`neighbours ${t === 'hawk' ? 'grow wary' : 'are reassured'}`); break; }
    case 'price': { if (e.good !== 'oil') break; const pct = clamp(e.pct, -50, 80); if (Math.abs(pct) < 5) break; let x = 0, m = 0;
      for (let i = 0; i < G.W.N; i++) { if (!S.nations[i].alive || !touch(i)) continue; const o = oilOf(G, i); if (o >= 5) { shock(G, i, Math.min(5, pct * 0.08), 60); x++; } else if (o < 1) { shock(G, i, -Math.min(4, pct * 0.03), 60); m++; } }
      out.push(`${x} oil exporters ${pct > 0 ? 'gain' : 'lose'} up to ${Math.min(5, Math.abs(pct * 0.08)).toFixed(1)}% of output; ${m} importers ${pct > 0 ? 'lose' : 'gain'} up to ${Math.min(4, Math.abs(pct * 0.03)).toFixed(1)}%`); break; }
  }
  return out;
}

// the player's decision on a held effect
export function decidePending(G, id, accept) {
  const R = realState(G); const k = R.pending.findIndex(x => x.id === id); if (k < 0) return null; const x = R.pending.splice(k, 1)[0];
  if (!accept) return { ok: true, msg: `Declined: ${describe(G, x.e)}.` };
  const why = problem(G, x.e); if (why) return { ok: false, msg: `Can't happen now: ${why}.` };
  apply(G, x.e); const rip = ripple(G, x.e, { ...R, mine: 'auto' }); addNews(G.S, { kind: 'real', head: `${String(x.item.headline).slice(0, 120)}`, text: `You let it happen in this world: ${describe(G, x.e)}.${rip.length ? ` Knock-on effects: ${rip.join('; ')}.` : ''}`, src: x.item.source || '', url: x.item.url || '' });
  return { ok: true, msg: `Done: ${describe(G, x.e)}.` };
}

// apply every unseen item from a feed (oldest first); returns how many were new
export function applyFeed(G, items) {
  const R = realState(G); if (!R.on || !Array.isArray(items)) return 0; let n = 0;
  for (const it of [...items].sort((x, y) => String(x.date).localeCompare(String(y.date)))) if (it && !R.seen.includes(it.id)) { applyRealItem(G, it); n++; }
  return n;
}
