// Nuclear strategy (no DOM; runs in Node). DESIGN.md "Nuclear strategy".
// Doctrine: every nuclear power declares how it would use its weapons, and the world reads it.
//  - nfu  (no first use): it will never strike first. Neighbours fear it less; the world trusts it more
//  - flex (flexible response): it keeps the option to strike first if losing badly
//  - low  (launch on warning): it fires back as soon as missiles are detected, before they land. The
//         strongest deterrent, but a false alarm can start a nuclear war
import { addLog, addNews } from './state.js';

export const DOCTRINES = {
  nfu: { name: 'No first use', desc: 'We will never use nuclear weapons first. Others fear us less and trust us more; a conventional attack on us is less risky for them.' },
  flex: { name: 'Flexible response', desc: 'We may use nuclear weapons first if our survival is at stake. Deters attack on us; the world is wary.' },
  low: { name: 'Launch on warning', desc: 'We retaliate the moment an attack is detected, before it lands. The strongest deterrent, but a false alarm can start a nuclear war.' },
};
const START = { CHN: 'nfu', IND: 'nfu', USA: 'flex', RUS: 'flex', GBR: 'flex', FRA: 'flex', PAK: 'flex', ISR: 'flex', PRK: 'low' };
const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';

export function initDoctrine(G) { const { S, W } = G; S.nations.forEach((n, i) => { if (!n.doc) n.doc = START[W.codes[i]] || 'flex'; }); S.nukeUsers ||= []; }
export const doctrineOf = (G, i) => G.S.nations[i].doc || 'flex';
export const usedNukes = (G, i) => (G.S.nukeUsers || []).includes(i);

export function setDoctrine(G, i, d) {
  const { S, W } = G; const n = S.nations[i]; if (!DOCTRINES[d]) return { ok: false, msg: 'Unknown doctrine' };
  if (n.doc === d) return { ok: false, msg: 'Already our doctrine' };
  if (n.docT && S.t - n.docT < 24 * 180) return { ok: false, msg: `Doctrine can change again ${Math.ceil((n.docT + 24 * 180 - S.t) / 24)} days from now` };
  const was = n.doc; n.doc = d; n.docT = S.t;
  const shift = d === 'nfu' ? 6 : d === 'low' ? -6 : was === 'nfu' ? -4 : 0;
  if (shift) for (let j = 0; j < W.N; j++) if (j !== i) S.op[j * W.N + i] = Math.max(-100, Math.min(100, S.op[j * W.N + i] + shift));
  addNews(S, { kind: 'nuclear', a: i, head: `${nm(G, i)} adopts a "${DOCTRINES[d].name.toLowerCase()}" nuclear doctrine`, text: DOCTRINES[d].desc.replace(/We |we |our |us /g, m => ({ 'We ': 'It ', 'we ': 'it ', 'our ': 'its ', 'us ': 'it ' })[m]) });
  return { ok: true, msg: `Nuclear doctrine: ${DOCTRINES[d].name}` };
}
// may nation a strike first at b? (no-first-use forbids it unless b has used nuclear weapons)
export function firstUseBlocked(G, a, b) { return doctrineOf(G, a) === 'nfu' && !usedNukes(G, b) ? `Your doctrine is no first use: ${nm(G, b)} has not used nuclear weapons. Change doctrine first (Nuclear tab).` : null; }
// how much a nuclear-armed target deters an attack (0 none .. 1 total), as the attacker reads its doctrine
export function deterrence(G, attacker, target) {
  const { S } = G; const t = S.nations[target], a = S.nations[attacker]; if (!(t.warheads > 0)) return 0;
  const d = doctrineOf(G, target); const base = d === 'low' ? 1 : d === 'flex' ? 0.9 : 0.5;
  return a.warheads > t.warheads * 2 ? base * 0.6 : base; // a much bigger arsenal emboldens
}
export function noteUse(G, a) { const S = G.S; (S.nukeUsers ||= []); if (!S.nukeUsers.includes(a)) S.nukeUsers.push(a); }
