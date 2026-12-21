import {choice as recordChoice,consequence} from './decisions.js';
// Decision cards: a steady flow of small choices (a defector, a strike, an ally asking for help...). One arrives
// every few real minutes at session pace (about every 2.5 real hours at live pace); each waits a while, then the
// cautious default is taken. Effects only touch stocks, stability and opinions, so they are safe at any time.
import { addLog } from './state.js';
import { op, addOp, atWar, enemiesOf, allied } from './sim.js';

const nm = (G, i) => G.W.countries[G.W.codes[i]].name;
const inc = G => Math.max(0.05, G.S.flow?.[G.S.player]?.money ?? 0.1);
const $B = b => b >= 1 ? `$${b.toFixed(1)}B` : `$${Math.round(b * 1000)}M`;
const pickOf = (G, l) => l.length ? l[Math.floor(G.rnd() * l.length)] : null;
const stab = (n, d) => { n.stab = Math.max(0, Math.min(100, (n.stab ?? 50) + d)); };
const others = G => G.S.nations.map((n, i) => i).filter(i => i !== G.S.player && G.S.nations[i].alive);
const rival = G => { const P = G.S.player; const e = enemiesOf(G, P); if (e.length) return pickOf(G, e); return pickOf(G, others(G).filter(i => op(G, i, P) < -20)) ?? pickOf(G, others(G)); };
const friend = G => { const P = G.S.player; return pickOf(G, others(G).filter(i => allied(G, i, P) || op(G, i, P) > 40)); };

// each deck entry: when it can come up, its text, and two or three choices; the last choice is the default
export const DECK = [
  { k: 'defector', when: G => rival(G) != null, make: G => { const j = rival(G); return { j, title: 'A defector', text: `A colonel from ${nm(G, j)} wants to defect, with plans in hand.` }; },
    opts: [{ label: 'Take him in', hint: '+30 research, they are angry', fx: (G, c, n) => { n.rp += 30; addOp(G, c.j, G.S.player, -6); } },
      { label: 'Trade him back', hint: 'better relations, a little cash', fx: (G, c, n) => { addOp(G, c.j, G.S.player, 6); n.money += inc(G) * 0.5; } },
      { label: 'Turn him away', hint: 'nothing happens', fx: () => { } }] },
  { k: 'strike', make: G => ({ title: 'Strike at an arms factory', text: 'Workers at a munitions plant have walked out over pay.' }),
    opts: [{ label: 'Meet their demands', hint: 'costs a day\'s income, +2 stability', fx: (G, c, n) => { n.money -= inc(G); stab(n, 2); } },
      { label: 'Break the strike', hint: '−4 stability', fx: (G, c, n) => stab(n, -4) },
      { label: 'Wait it out', hint: 'lose 15% of munitions, −1 stability', fx: (G, c, n) => { if (n.ammo != null) n.ammo *= 0.85; stab(n, -1); } }] },
  { k: 'allyhelp', when: G => friend(G) != null && enemiesOf(G, friend(G)).length > 0, make: G => { const l = others(G).filter(i => (allied(G, i, G.S.player) || op(G, i, G.S.player) > 40) && enemiesOf(G, i).length); const j = pickOf(G, l) ?? friend(G); return { j, title: 'An ally asks for air cover', text: `${nm(G, j)} is at war and asks us to fly cover for its troops.` }; },
    opts: [{ label: 'Send the jets', hint: 'uses oil, they will remember', fx: (G, c, n) => { n.oil = Math.max(0, n.oil - 15); addOp(G, c.j, G.S.player, 12); } },
      { label: 'Send supplies only', hint: 'some munitions', fx: (G, c, n) => { if (n.ammo != null) n.ammo = Math.max(0, n.ammo - 20); addOp(G, c.j, G.S.player, 5); } },
      { label: 'Decline', hint: 'they are disappointed', fx: (G, c) => addOp(G, c.j, G.S.player, -6) }] },
  { k: 'leak', make: G => ({ title: 'A leak', text: 'A newspaper has printed details of our defence plans.' }),
    opts: [{ label: 'Prosecute the source', hint: '−3 stability', fx: (G, c, n) => stab(n, -3) },
      { label: 'Change the plans', hint: 'costs half a day\'s income', fx: (G, c, n) => { n.money -= inc(G) * 0.5; } },
      { label: 'Say nothing', hint: '−1 stability', fx: (G, c, n) => stab(n, -1) }] },
  { k: 'refugees', when: G => G.S.wars.length > 0, make: G => { const w = pickOf(G, G.S.wars); const j = w[0] === G.S.player ? w[1] : w[0]; return { j, title: 'Refugees at the border', text: `People fleeing the fighting around ${nm(G, j)} are arriving at our border.` }; },
    opts: [{ label: 'Welcome them', hint: '+manpower, costs money, −1 stability', fx: (G, c, n) => { n.manpower += 5; n.money -= inc(G) * 0.5; stab(n, -1); } },
      { label: 'Fund camps abroad', hint: 'costs a day\'s income, goodwill', fx: (G, c, n) => { n.money -= inc(G); for (const i of others(G)) if (op(G, i, G.S.player) > 20) addOp(G, i, G.S.player, 1); } },
      { label: 'Close the border', hint: '+1 stability, others frown', fx: (G, c, n) => { stab(n, 1); addOp(G, c.j, G.S.player, -3); } }] },
  { k: 'skirmish', when: G => rival(G) != null, make: G => { const j = rival(G); return { j, title: 'Border skirmish', text: `Shots were exchanged with ${nm(G, j)}'s patrols at the border.` }; },
    opts: [{ label: 'Retaliate', hint: '+2 stability, relations sour', fx: (G, c, n) => { stab(n, 2); addOp(G, c.j, G.S.player, -12); } },
      { label: 'Apologise', hint: 'relations improve, −2 stability', fx: (G, c, n) => { addOp(G, c.j, G.S.player, 5); stab(n, -2); } },
      { label: 'Lodge a protest', hint: 'relations sour a little', fx: (G, c) => addOp(G, c.j, G.S.player, -3) }] },
  { k: 'oil', make: G => ({ title: 'An oil find', text: 'Surveyors report a promising oil field.' }),
    opts: [{ label: 'Develop it', hint: 'costs 2 days of income, +60 oil', fx: (G, c, n) => { n.money -= inc(G) * 2; n.oil += 60; } },
      { label: 'Sell the rights', hint: '+1 day of income', fx: (G, c, n) => { n.money += inc(G); } },
      { label: 'Leave it in the ground', hint: 'nothing happens', fx: () => { } }] },
  { k: 'scientist', when: G => others(G).length > 0, make: G => { const j = pickOf(G, others(G)); return { j, title: 'A scientist wants to move', text: `A leading engineer from ${nm(G, j)} asks to work for us.` }; },
    opts: [{ label: 'Hire her', hint: 'costs a day\'s income, +40 research', fx: (G, c, n) => { n.money -= inc(G); n.rp += 40; addOp(G, c.j, G.S.player, -3); } },
      { label: 'Decline politely', hint: 'nothing happens', fx: () => { } }] },
  { k: 'protest', make: G => ({ title: 'Protests in the capital', text: 'Thousands march against rising prices.' }),
    opts: [{ label: 'Cut fuel taxes', hint: 'costs a day\'s income, +3 stability', fx: (G, c, n) => { n.money -= inc(G); stab(n, 3); } },
      { label: 'Send in the police', hint: '−3 stability', fx: (G, c, n) => stab(n, -3) },
      { label: 'Let it run its course', hint: '−2 stability', fx: (G, c, n) => stab(n, -2) }] },
  { k: 'flood', make: G => ({ title: 'Floods', text: 'Heavy rain has flooded a river valley.' }),
    opts: [{ label: 'Send the army to help', hint: 'costs half a day\'s income, +3 stability', fx: (G, c, n) => { n.money -= inc(G) * 0.5; stab(n, 3); } },
      { label: 'Leave it to the regions', hint: '−2 stability', fx: (G, c, n) => stab(n, -2) }] },
  { k: 'dealer', make: G => ({ title: 'An arms dealer calls', text: 'A broker offers surplus shells at a discount, no questions asked.' }),
    opts: [{ label: 'Buy', hint: 'costs a day\'s income, +80 munitions', fx: (G, c, n) => { n.money -= inc(G); n.ammo = (n.ammo ?? 0) + 80; } },
      { label: 'Report him', hint: 'allies approve', fx: (G) => { for (const i of others(G)) if (allied(G, i, G.S.player)) addOp(G, i, G.S.player, 2); } },
      { label: 'Ignore him', hint: 'nothing happens', fx: () => { } }] },
  { k: 'breach', when: G => rival(G) != null, make: G => { const j = rival(G); return { j, title: 'A cyber breach', text: `Hackers linked to ${nm(G, j)} are inside a ministry network.` }; },
    opts: [{ label: 'Hack back', hint: '+20 research, relations sour', fx: (G, c, n) => { n.rp += 20; addOp(G, c.j, G.S.player, -8); } },
      { label: 'Patch and harden', hint: 'costs half a day\'s income', fx: (G, c, n) => { n.money -= inc(G) * 0.5; } },
      { label: 'Ignore it', hint: 'they steal 20 research', fx: (G, c, n) => { n.rp = Math.max(0, n.rp - 20); } }] },
  { k: 'reinforce', when: G => enemiesOf(G, G.S.player).length > 0, make: G => ({ title: 'A general asks for men', text: 'A front commander says his divisions are worn thin.' }),
    opts: [{ label: 'Send replacements', hint: 'uses manpower, heals the front-line armies 15%', fx: (G, c, n) => { n.manpower = Math.max(0, n.manpower - 10); for (const a of G.S.armies) if (a.o === G.S.player && G.btl.has(a.loc)) for (const u of a.u) u.hp = Math.min(u.hp * 1.15, u.hp + 30); } },
      { label: 'Hold the line', hint: 'nothing happens', fx: () => { } }] },
  { k: 'festival', make: G => ({ title: 'A national win', text: 'Our team has won an international championship.' }),
    opts: [{ label: 'Throw a parade', hint: 'costs half a day\'s income, +3 stability', fx: (G, c, n) => { n.money -= inc(G) * 0.5; stab(n, 3); } },
      { label: 'Send congratulations', hint: '+1 stability', fx: (G, c, n) => stab(n, 1) }] },
  { k: 'smuggling', make: G => ({ title: 'A smuggling ring', text: 'Customs has uncovered a fuel smuggling ring run by officials.' }),
    opts: [{ label: 'Prosecute everyone', hint: 'costs half a day\'s income, +2 stability', fx: (G, c, n) => { n.money -= inc(G) * 0.5; stab(n, 2); } },
      { label: 'Quietly take a cut', hint: '+1 day of income, −2 stability', fx: (G, c, n) => { n.money += inc(G); stab(n, -2); } }] },
  { k: 'satellite', when: G => rival(G) != null, make: G => { const j = rival(G); return { j, title: 'A spy satellite overhead', text: `A satellite from ${nm(G, j)} is photographing our bases.` }; },
    opts: [{ label: 'Jam it', hint: 'uses oil, relations sour a little', fx: (G, c, n) => { n.oil = Math.max(0, n.oil - 5); addOp(G, c.j, G.S.player, -4); } },
      { label: 'Move the aircraft', hint: 'costs half a day\'s income', fx: (G, c, n) => { n.money -= inc(G) * 0.5; } },
      { label: 'Ignore it', hint: 'nothing happens', fx: () => { } }] },
  { k: 'winter', make: G => ({ title: 'A hard winter forecast', text: 'Forecasters warn of a cold season ahead.' }),
    opts: [{ label: 'Stockpile fuel', hint: 'costs a day\'s income, +40 oil', fx: (G, c, n) => { n.money -= inc(G); n.oil += 40; } },
      { label: 'Trust the markets', hint: 'nothing happens', fx: () => { } }] },
  { k: 'loan', make: G => ({ title: 'A loan offer', text: 'A sovereign fund offers cheap credit.' }),
    opts: [{ label: 'Take it', hint: '+3 days of income now, −1 stability (austerity talk)', fx: (G, c, n) => { n.money += inc(G) * 3; stab(n, -1); } },
      { label: 'Decline', hint: 'nothing happens', fx: () => { } }] },
];

export const cardsOf = G => (G.S.cards ||= { open: [], next: 0, n: 0, made: 0 });
// real minutes between cards: 4 at session pace, 150 at live pace
const every = G => Math.max(1, Math.round((G.S.scn?.pace === 'session' ? 4 / 60 : 2.5) * (G.S.rate || 4.8)));

export function cardsTick(G, ctx) {
  const { S } = G; const C = cardsOf(G); const P = S.player; const n = S.nations[P]; if (!n?.alive) return;
  followUp(G,C,n);
  for (const c of [...C.open]) if (S.t >= c.exp) decide(G, c.id, DECK.find(d => d.k === c.k).opts.length - 1, ctx, true);
  if (S.t < C.next) return; C.next = S.t + every(G);
  if (C.open.length >= 3) return;
  const recent = new Set(C.recent || []);
  const pool = DECK.filter(d => !recent.has(d.k) && (!d.when || d.when(G)));
  const d = pickOf(G, pool); if (!d) return;
  const c = { id: ++C.n, k: d.k, t: S.t, exp: S.t + every(G) * 3, ...d.make(G) };
  C.open.push(c); C.recent = [...(C.recent || []), d.k].slice(-6);
  ctx?.emit({ type: 'card', c });
}

export function decide(G, id, k, ctx, auto = false) {
  const C = cardsOf(G); const i = C.open.findIndex(c => c.id === id); if (i < 0) return { ok: false, msg: 'That matter has been settled' };
  const c = C.open[i]; const d = DECK.find(x => x.k === c.k); const o = d.opts[k]; if (!o) return { ok: false, msg: 'No such choice' };
  const outcome=finding(G,c,k);
  const record=recordChoice(G.S,c.title,(auto?'No answer · ':'')+o.label,o.hint,{pending:!!outcome});
  if(outcome)(C.pending??=[]).push({...outcome,auto,choice:o.label,decision:record.id});
  C.open.splice(i, 1); const n = G.S.nations[G.S.player];
  try { o.fx(G, c, n); } catch (e) { /* a stale subject: nothing happens */ }
  n.money = Math.max(n.money, -1e9); C.made++;
  addLog(G.S, 'decision', `${c.title}: ${auto ? 'no answer, so ' : ''}${o.label.toLowerCase()}.`);
  return { ok: true, msg: `${c.title}: ${o.label}.` };
}
export const cardOpts = c => DECK.find(d => d.k === c.k)?.opts || [];

// A delayed finding belongs to the original decision, including its fiscal
// baseline. Reopening a save or changing the tax rate can't rewrite the bill.
const inquiries={
  strike:['labor',['Overtime resumed and the union signed a new contract.',6],['Other factories joined a sympathy strike.',-10],['The stoppage spread to suppliers.',-5]],
  protest:['labor',['Commuters welcomed lower fuel bills.',5],['Footage of the crackdown brought unions into the streets.',-11],['The marches grew after ministers stayed silent.',-6]],
  loan:['business',['The first repayment came due. Creditors collected a day of income.',-4],['The treasury avoided new debt.',2]],
  skirmish:['military',['Reserve crews were called up for a second night on the border.',-5],['Field commanders objected to the apology.',-4],['A liaison reopened the border hotline.',3]],
  allyhelp:['military',['Pilots returned with experience but the crews need rest.',4],['A joint supply office opened.',3],['Partner officers pulled out of a joint exercise.',-6]],
  flood:['labor',['Relief crews reopened the valley road.',6],['Local shelters ran out of beds.',-8]],
  leak:['media',['Editors walked out of the press briefing.',-8],['Revised plans reassured the oversight committee.',3],['Unanswered questions kept the leak in the headlines.',-5]],
  smuggling:['business',['Legitimate fuel traders returned to the ports.',6],['Receipts linking officials to the ring reached the press.',-10]],
  winter:['labor',['Heating reserves covered the first cold snap.',4],['Heating bills surged during the cold snap.',-5]],
  reinforce:['military',['The front line rotated exhausted units home.',5],['The commander reported mounting fatigue.',-6]]
};
export function needsMeeting(c,k){
  return ({protest:1,strike:1,skirmish:0,allyhelp:0,loan:0,reinforce:0,leak:0})[c.k]===k;
}
function finding(G,c,k){
  const row=inquiries[c.k],effect=row?.[k+1];
  if(!effect)return;
  const [story,delta]=effect;
  const bill=c.k==='loan'&&k===0?inc(G):0;
  const stability=delta<=-8?-3:delta<0?-1:1;
  const summary=story+' '+row[0]+' support '+(delta>0?'+':'')+delta+', stability '+(stability>0?'+':'')+stability+'.';
  return {title:c.title,at:G.S.t+48,bloc:row[0],delta,bill,stability,summary};
}
export function cabinetReview(G,c,k){
  const opts=cardOpts(c),choice=opts[k],future=finding(G,c,k);
  const title=future.bloc==='military'?'Chief of Staff':future.bloc==='business'?'Treasury Secretary':'Chief of Staff for Domestic Policy';
  const alternative=opts.find((o,i)=>i!==k);
  return {title,opening:c.text+' You chose “'+choice.label+'”. Ask about the cost, the risks or an alternative.',
    turn(stage,text){
      if(/\b(cancel|stop|withdraw|reconsider|stand down)\b/i.test(text))return {cancel:true};
      if(stage===1 && /^(i )?(approve|confirm|proceed|go ahead|accept|authorize)( the (decision|plan|order|risks?))?[.!]?$/i.test(text))
        return {stage:2,line:'I’ll brief the cabinet when you sign. We will review the outcome in two days.'};
      const n=G.S.nations[G.S.player];
      const answer=/alternative|instead|else|other|option/i.test(text)?'We could choose “'+alternative.label+'”. The tradeoff is '+alternative.hint+'.':
        /price|cost|risk|impact|happen|why|consequence|afford|effect|support|recommend|approval|danger|concern/i.test(text)?
        'The immediate tradeoff is '+choice.hint+'. Stability is '+Math.round(n.stab)+'%. Our two-day forecast is “'+future.summary+'”':'';
      return answer?{stage:1,line:answer+' Say “proceed” to prepare the decision, or “reconsider” to go back.'}:
        {stage,line:stage?'Say “proceed”, ask another question, or say “reconsider”.':'Before signing, ask about the risks or another option.'};
    }};
}
function followUp(G,C,n){
  if(!C.pending?.length)return;
  const later=[];
  for(const item of C.pending){
    if(item.at>G.S.t){later.push(item);continue;}
    const blocs=n.gov?.blocs;
    if(blocs)blocs[item.bloc]=Math.min(100,Math.max(0,blocs[item.bloc]+item.delta));
    n.money-=item.bill;stab(n,item.stability);
    consequence(G.S,item.decision,item.summary,true);
    addLog(G.S,'decision',item.title+' · '+item.summary);
    (C.reports??=[]).unshift(item);C.reports.length=Math.min(6,C.reports.length);
  }
  C.pending=later;
}
