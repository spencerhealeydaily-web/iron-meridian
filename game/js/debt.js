// Debt and credit (no DOM; runs in Node). DESIGN.md "Economy".
// Nations borrow on the bond markets at a rate set by their credit rating (debt against GDP, stability, wars,
// past defaults). Interest is paid daily. A nation that runs out of money with debts it cannot service
// defaults: half its debt is written off, its rating collapses, it is shut out of borrowing for a year, and
// the country is shaken. Before that, the IMF offers a cheap rescue loan with conditions for a year:
// welfare spending capped at 5%, no new recruitment, and a stability hit from austerity.
import { addLog, addNews } from './state.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]]?.name || '?';
const RATINGS = [[85, 'AAA'], [75, 'AA'], [65, 'A'], [55, 'BBB'], [45, 'BB'], [35, 'B'], [25, 'CCC'], [0, 'D']];
export const annualGDP = (G, i) => Math.max(1, (G.S.lastDaily?.[i]?.gdp || G.W.countries[G.W.codes[i]].gdp || 1000) / 1000); // $B
export function creditScore(G, i) {
  const { S } = G; const n = S.nations[i]; const wars = S.wars.filter(w => w[0] === i || w[1] === i).length;
  let s = 95 - (n.debt || 0) / annualGDP(G, i) * 60 - (n.stab < 40 ? 15 : 0) - wars * 8 - (n.tier >= 3 ? 10 : 0) + (n.tier <= 1 ? 5 : 0);
  if (n.defaulted > S.t) s -= 50; if (n.money < 0) s -= 15; if (G.unRegime?.(i)) s -= 20;
  const e = S.econ?.nat?.[i]; if (e) { s -= Math.max(0, e.infl - 5) * 0.4 + (e.cb === 'captured' ? 6 : 0); } // markets distrust inflation and a central bank that takes orders
  if ((S.interv?.swift || []).some(x => x[1] === i)) s -= 25; if (S.interv?.failed?.[i]) s -= 30;
  return Math.max(0, Math.min(100, s));
}
export const rating = (G, i) => RATINGS.find(([m]) => creditScore(G, i) >= m)[1];
export const rate = (G, i) => (G.S.nations[i].imf?.until > G.S.t ? 0.01 : 0.02 + (100 - creditScore(G, i)) * 0.0012 + (G.S.ev?.fin?.until > G.S.t ? 0.02 : 0)); // annual; dearer in a financial crisis
export const interestDaily = (G, i) => (G.S.nations[i].debt || 0) * rate(G, i) / 365;
export function borrowLimit(G, i) { return Math.max(0, annualGDP(G, i) * 0.9 - (G.S.nations[i].debt || 0)); }

export function borrowProblem(G, i, amt) {
  const n = G.S.nations[i]; if (!(amt > 0)) return 'Choose an amount';
  if (n.defaulted > G.S.t) return 'Shut out of the bond markets after a default';
  if (rating(G, i) === 'D' || rating(G, i) === 'CCC') return 'No lender will take your bonds at this rating';
  if (amt > borrowLimit(G, i)) return `Lenders cap your debt near 90% of GDP: at most $${borrowLimit(G, i).toFixed(1)}B more`;
  return null;
}
export function borrow(G, i, amt) {
  const why = borrowProblem(G, i, amt); if (why) return { ok: false, msg: why };
  const n = G.S.nations[i]; n.money += amt; n.debt = (n.debt || 0) + amt;
  return { ok: true, msg: `Borrowed $${amt.toFixed(1)}B at ${(rate(G, i) * 100).toFixed(1)}% a year` };
}
export function repay(G, i, amt) {
  const n = G.S.nations[i]; amt = Math.min(amt, n.debt || 0, Math.max(0, n.money)); if (!(amt > 0)) return { ok: false, msg: 'Nothing to repay' };
  n.money -= amt; n.debt -= amt; return { ok: true, msg: `Repaid $${amt.toFixed(1)}B` };
}
// the IMF's offer: about 10% of GDP at 1%, with conditions
export function imfOffer(G, i) {
  const n = G.S.nations[i]; if (n.imf?.until > G.S.t) return null;
  if (!(n.money < 0 || ['CCC', 'D', 'B'].includes(rating(G, i)))) return null;
  return { amt: Math.max(1, +(annualGDP(G, i) * 0.1).toFixed(1)), days: 365 };
}
export function acceptIMF(G, i) {
  const { S } = G; const o = imfOffer(G, i); if (!o) return { ok: false, msg: 'The IMF has nothing to offer you now' };
  const n = S.nations[i]; n.money += o.amt; n.debt = (n.debt || 0) + o.amt; n.imf = { until: S.t + 24 * o.days, amt: o.amt };
  n.budget.wel = Math.min(n.budget.wel, 0.05); n.stab = Math.max(0, n.stab - 5);
  addNews(S, { kind: 'politics', a: i, head: `IMF rescue for ${nm(G, i)}`, text: `${nm(G, i)} takes a $${o.amt}B IMF loan, and must cut welfare spending and freeze military recruitment for a year.` });
  return { ok: true, msg: `IMF loan of $${o.amt}B accepted: welfare capped at 5% and no recruitment for a year` };
}
export const underIMF = (G, i) => G.S.nations[i].imf?.until > G.S.t;

// daily: interest, defaults, the AI's borrowing
export function debtDaily(G) {
  const { S, W } = G;
  for (let i = 0; i < W.N; i++) {
    const n = S.nations[i]; if (!n.alive) continue;
    if (underIMF(G, i)) n.budget.wel = Math.min(n.budget.wel, 0.05);
    if (n.debt > 0) {
      n.money -= interestDaily(G, i);
      const inc = G._inc?.[i] || 0.05;
      if (n.money < -inc * 8) { // cannot service the debt: default
        const cut = n.debt * 0.5; n.debt -= cut; n.money = Math.max(n.money, -inc); n.defaulted = S.t + 24 * 365; n.stab = Math.max(0, n.stab - 20);
        addNews(S, { kind: 'politics', a: i, head: `${nm(G, i)} defaults on its debt`, text: `${nm(G, i)} has stopped paying its creditors. $${cut.toFixed(1)}B of debt is written off, and it is shut out of the markets for a year.` });
        if (i === S.player) addLog(S, 'war', `DEFAULT: you could not pay your creditors. Half your debt ($${cut.toFixed(1)}B) is written off, but you cannot borrow for a year and the country is in turmoil.`);
      }
    }
    if (i === S.player) continue;
    // computer nations: borrow when short, take the IMF when broke, repay when flush
    // (balance pass: the trigger was a flat $1B, so every small economy borrowed every day up to its limit)
    const inc = G._inc?.[i] || 0.01; const amt = Math.min(5, annualGDP(G, i) * 0.02);
    if (n.money < inc * 2 && (n.money < 0 || (n.debt || 0) < annualGDP(G, i) * 0.3) && !borrowProblem(G, i, amt)) borrow(G, i, amt);
    else if (n.money < 0 && imfOffer(G, i) && G.rnd() < 0.2) acceptIMF(G, i);
    else if (n.debt > 0 && n.money > inc * 30) repay(G, i, n.money * 0.25);
  }
}
