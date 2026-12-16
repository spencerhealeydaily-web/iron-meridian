// Leaders who type back (no DOM). When no AI model is available, or the AI's quota or budget has run out, the other
// governments still write like competent people: replies that answer what the player actually said, give reasons
// for a yes or a no, and react on their own to what the player does (war, sanctions, aid, attacks, accusations).
// With the AI live, strategist.js and claude.js write the words and this module stays quiet.
// No real person is named: messages are signed by an office ("Office of the President of France").
import {agenda,dailyOffers,tradeRequest} from './correspondence.js';
import { op, atWar, allied, hasTreaty, enemiesOf, nationStrength, nm } from './sim.js';
import { neighborsOf, pushMsg, offer, ruleEvaluate } from './ai.js';

const DAY = 24;
const PRESIDENT = new Set(['USA', 'FRA', 'BRA', 'MEX', 'KOR', 'IDN', 'PHL', 'ARG', 'COL', 'CHL', 'PER', 'NGA', 'KEN', 'ZAF', 'TUR', 'RUS', 'UKR', 'EGY', 'IRN', 'CHN', 'VEN', 'TWN', 'POL', 'BLR', 'KAZ', 'UZB', 'AZE', 'SYR', 'GHA', 'ECU', 'BOL', 'CUB', 'VNM']);
const MONARCH = { SAU: 'the Royal Court of Saudi Arabia', ARE: 'the Presidential Court of the UAE', QAT: 'the Amiri Diwan of Qatar', KWT: 'the Amiri Diwan of Kuwait', OMN: 'the Royal Office of Oman', BHR: 'the Royal Court of Bahrain', JOR: 'the Royal Hashemite Court', MAR: 'the Royal Cabinet of Morocco', BRN: 'the Prime Minister\'s Office of Brunei', SWZ: 'the Royal Office of eSwatini' };
export function office(G, i) {
  const c = G.W.codes[i]; const n = G.S.nations[i]; const name = nm(G, i);
  if (MONARCH[c]) return MONARCH[c]; if (c === 'PRK') return 'the Office of the Supreme Leader of North Korea';
  if (n.gov?.regime === 'junta') return `the ruling military council of ${name}`;
  return `the Office of the ${PRESIDENT.has(c) ? 'President' : 'Prime Minister'} of ${name}`;
}
// a stable but varied choice: the same situation doesn't always read the same
const pick = (G, arr, salt = 0) => arr[Math.abs(Math.floor(G.S.t / 24) * 31 + salt * 17 + arr.length * 7) % arr.length];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// how the speaker sees the player
function stanceOn(G, i) {
  const P = G.S.player; const o = op(G, i, P); const ratio = (nationStrength(G, P) + 1) / (nationStrength(G, i) + 1);
  const theirWars = enemiesOf(G, P); const myFriendsAtWarWithThem = theirWars.filter(e => allied(G, i, e) || op(G, i, e) > 50);
  const myEnemiesTheyFight = theirWars.filter(e => op(G, i, e) < -40);
  return { o, ratio, war: atWar(G, i, P), ally: allied(G, i, P), border: neighborsOf(G, i).includes(P), friendsHit: myFriendsAtWarWithThem, commonFoes: myEnemiesTheyFight, nukes: G.S.nations[i].warheads > 0, type: G.S.nations[i].lead?.type || 'opportunist' };
}
const TOPICS = {
  peace: /\b(peace|cease-?fire|truce|armistice|end (the|this) war|stop fighting)\b/i,
  trade: /\b(trade|tariff|econom|business|invest|market|export|import)/i,
  alliance: /\b(alliance|ally|allies|defen[cs]e pact|stand together|together against)\b/i,
  aid: /\b(aid|help|loan|money|billion|fund|support us|assist)/i,
  threat: /\b(war|attack|destroy|invade|bomb|surrender|or else|regret|crush|annihilat|wipe)/i,
  nuclear: /\b(nuke|nuclear|warhead|atomic)/i,
  apology: /\b(sorry|apolog|forgive)/i,
  migration: /\b(migra|refugee|asylum|border crossing|deport)/i,
  drugs: /\b(drug|cartel|fentanyl|cocaine|heroin|smuggl)/i,
  terror: /\b(terror|extremis|jihad|militant)/i,
  thanks: /\b(thank|grateful|appreciate)/i,
};
function mentioned(G, i, text) { const { W } = G; const out = []; const t = (text || '').toLowerCase(); if (t.length < 4) return out; for (let j = 0; j < W.N; j++) { if (j === i || j === G.S.player) continue; const n = (W.countries[W.codes[j]]?.name || '').toLowerCase(); if (n.length > 3 && t.includes(n)) out.push(j); if (out.length >= 2) break; } return out; }

// ---- replies to the player's messages and proposals ----
const LABEL = { trade: 'trade agreement', nap: 'non-aggression pact', alliance: 'alliance', access: 'military access agreement', peace: 'peace', aid: 'aid' };
export function reasonsAgainst(G, i, type) {
  const s = stanceOn(G, i); const r = [];
  if (s.o < 0) r.push(pick(G, ['our people do not trust your government', 'relations between us are not where they would need to be', 'your recent conduct has not earned that trust'], i));
  if (s.friendsHit.length) r.push(`you are at war with ${nm(G, s.friendsHit[0])}, a country we stand with`);
  if (type === 'alliance' && s.type === 'isolationist') r.push('we keep out of other nations\' quarrels');
  if (type === 'alliance' && enemiesOf(G, G.S.player).length && !s.commonFoes.length) r.push(`an alliance would drag us into your war with ${nm(G, enemiesOf(G, G.S.player)[0])}`);
  if (type === 'access' && s.o < 50) r.push('foreign troops on our soil are a step our parliament and people will not take lightly');
  if (type === 'peace' && s.ratio < 0.8) r.push('the war is going our way, and the terms would have to reflect that');
  if (type === 'trade' && (G.S.sanctions || []).some(x => x[0] === G.S.player && x[1] === i)) r.push('your sanctions on us are still in place');
  if (!r.length) r.push({ alliance: 'an alliance is a commitment we make only with our closest partners, and we are not there yet', nap: 'we see no threat between us that a pact would solve', trade: 'our industries are not ready for the competition', access: 'we do not open our territory to foreign armies', peace: 'the terms on the table do not yet answer our demands' }[type] || 'the timing is wrong for us');
  return r;
}
export function reply(G, i, proposal, text, accept) {
  const s = stanceOn(G, i); const P = G.S.player; const parts = []; const t = text || '';
  const hit = Object.fromEntries(Object.entries(TOPICS).map(([k, re]) => [k, re.test(t)]));
  // Unknown messages still get a concrete negotiating position.
  if(!proposal && !Object.values(hit).some(Boolean) && !mentioned(G,i,t).length)
    return agenda(G,i)+'\n— '+cap(office(G,i));
  // a formal proposal
  if (proposal) {
    const what = LABEL[proposal] || proposal;
    if (accept) parts.push(pick(G, [`We accept the ${what}. Our officials will see that it is honoured.`, `The ${what} is agreed. May it serve both our peoples.`, `Agreed. We sign the ${what} in good faith and expect the same of you.`], 2));
    else { const r = reasonsAgainst(G, i, proposal); parts.push(r.length ? `We cannot agree to the ${what} now: ${r.slice(0, 2).join(', and ')}.` : `We cannot agree to the ${what} at this time. Ask us again when circumstances change.`); }
  }
  // what they actually wrote about
  if (hit.apology) parts.push(s.o > -30 ? 'Your words are noted and appreciated. Deeds will matter more.' : 'An apology costs little. We will judge you by what you do next.');
  if (hit.thanks && !proposal) parts.push(pick(G, ['There is no need for thanks between partners.', 'We are glad it helped.'], 3));
  if (hit.peace && !proposal) parts.push(s.war ? agenda(G,i) : 'We are already at peace. A non-aggression pact would put that understanding in writing.');
  if (hit.trade && !proposal) parts.push(hasTreaty(G,i,P,'trade') ? 'Our trade agreement is active. Name a quantity of oil or steel and we can quote a single shipment.' :
    !s.war && ruleEvaluate(G,i,'trade') ? 'Send a formal trade proposal. A pact can add up to 3% income for each partner before modifiers.' :
    'We cannot sign a trade agreement while '+(s.war?'we are at war':s.o<=5?'our opinion of your government is '+s.o+' (we need at least 6)':'sanctions are in force')+'.');
  if (hit.alliance && !proposal) parts.push(s.ally ? 'Our alliance stands.' : s.war ? 'We would need a peace settlement first.' :
    ruleEvaluate(G,i,'alliance') ? 'We are ready for a defensive alliance. Send us the formal treaty.' :
    s.o<=55 ? 'Our current opinion is '+s.o+'. Our cabinet requires at least 56 before we can discuss an alliance.' : 'We will not enter an alliance against one of our treaty partners.');
  if (hit.aid && !hit.thanks) parts.push(G.S.nations[i].money > 20 && s.o > 30 ? 'We can consider financial aid. Send a package through Negotiate a deal with the amount requested and your proposed terms.' : 'Our budget or relations rule out a cash grant. Would a shipment of steel or oil help?');
  if (hit.nuclear) parts.push(s.nukes ? 'Let there be no misunderstanding: any nuclear use against us or our allies would be answered in kind.' : 'Talk of nuclear weapons alarms the whole world. We urge restraint.');
  else if (hit.threat && !hit.peace) parts.push(s.ratio > 2 && !s.nukes ? 'We hear the threat. We will defend ourselves, and we will not be the only ones who answer it.' : pick(G, ['Threats do not move us. Our forces are ready.', 'We will not be intimidated. Choose your next step carefully.', 'If you want war, you will find us prepared.'], 4));
  if (hit.migration) parts.push(s.border ? 'Our border is a shared responsibility. We are willing to coordinate on migration if you are.' : 'Migration is a matter we handle under our own laws.');
  if (hit.drugs) parts.push(s.o > 0 ? 'We share your concern about the drug trade and will cooperate against the cartels.' : 'The drug trade feeds on demand in your country as much as on supply in ours.');
  if (hit.terror) parts.push('We condemn terrorism in every form and will share what we know.');
  for (const j of mentioned(G, i, t)) { const o = op(G, i, j); parts.push(o > 50 ? `As for ${nm(G, j)}: they are our friends, and we will not act against them.` : o < -40 ? `As for ${nm(G, j)}: we share your concerns about them.` : `As for ${nm(G, j)}: our relations with them are our own affair.`); }
  // close
  if (parts.length < 2 && !proposal && !hit.peace && !hit.trade) parts.push(agenda(G,i));
  return `${parts.slice(0, 5).join(' ')}\n— ${cap(office(G, i))}`;
}
export function ruleOpinionChange(text) { const t = text || ''; return !TOPICS.peace.test(t) && (TOPICS.threat.test(t) || TOPICS.nuclear.test(t)) ? -6 : TOPICS.apology.test(t) || TOPICS.thanks.test(t) ? 3 : 0; }

// ---- messages they send on their own (only while the AI isn't writing them) ----
const V = G => (G.S.voice ||= { sent: {}, day: -1, today: 0 });
function say(G, i, key, text) { const X = V(G); if (X.sent[key]!=null || X.today >= 3) return false; X.sent[key] = G.S.t; X.today++; pushMsg(G, i, 'them', `${text}\n— ${cap(office(G, i))}`); return true; }
export function dailyCorrespondence(G) {
  dailyOffers(G);
  const { S, W } = G; if (S.strat?.live) return; const X = V(G); const day = Math.floor(S.t / DAY); if (X.day === day) return; X.day = day; X.today = 0; const P = S.player;
  for (const [k, t] of Object.entries(X.sent)) if (S.t - t > DAY * 120) delete X.sent[k];
  const recent = S.log.filter(l => S.t - l.t < DAY * 2);
  for (const l of recent) {
    if (l.kind === 'war' && /declared war on/.test(l.msg)) {
      if (l.a === P && l.b != null) { // the player started a war: friends of the victim warn, its enemies cheer
        for (let j = 0; j < W.N; j++) { if (j === P || j === l.b || !S.nations[j].alive) continue; const o = op(G, j, l.b);
          if (allied(G, j, l.b)) say(G, j, `warn${l.t}:${j}`, `Your attack on ${nm(G, l.b)}, our ally, is an attack on us. Withdraw your forces, or face the consequences of our treaty.`);
          else if (o > 60 && op(G, j, P) < 50) say(G, j, `warn${l.t}:${j}`, `We condemn your attack on ${nm(G, l.b)} in the strongest terms. We call on you to stop this war now.`);
          else if (o < -60 && op(G, j, P) > 0) say(G, j, `cheer${l.t}:${j}`, `${nm(G, l.b)} has had this coming for a long time. You will find us understanding of your position.`); }
      }
      if (l.b === P && l.a != null) for (let j = 0; j < W.N; j++) { if (j === P || j === l.a || !S.nations[j].alive) continue; if (allied(G, j, P) || op(G, j, P) > 60) say(G, j, `sol${l.t}:${j}`, `After ${nm(G, l.a)} declared war, we reviewed support options. Ask us for a quote on oil or steel, or send us a package through Negotiate a deal.`); }
    }
    if (l.a === P && l.b != null && /imposed sanctions on/.test(l.msg)) say(G, l.b, `sanc${l.t}`, pick(G, ['Your sanctions are an act of economic aggression. They will hurt your own businesses as much as our people, and we will respond.', 'We reject your sanctions. They will not change our policy; they will only poison relations between our countries.'], l.b));
    if (l.a === P && l.b != null && /in aid to/.test(l.msg)) say(G, l.b, `aid${l.t}`, op(G, l.b, P) > -20 ? 'Your aid has arrived. Our people will remember this generosity.' : 'We acknowledge your aid. It is a beginning.');
  }
  for (const nw of (S.news || []).filter(x => S.t - x.t < DAY * 2 && x.a === P && /^(Bombing|Massacre|Attack) in /.test(x.head || ''))) {
    let k = 0; for (let j = 0; j < W.N && k < 2; j++) if (j !== P && S.nations[j].alive && (allied(G, j, P) || op(G, j, P) > 55)) { if (say(G, j, `atk${nw.t}:${j}`, `We are horrified by the attack in your country. Our thoughts are with the victims and their families. Our security services are at your disposal.`)) k++; }
  }
  // A scarce resource triggers an actual, budgeted purchase request.
  if(X.today<3 && day%3===0 && (S.offers||[]).filter(o=>o.type==='shipment').length<3) {
    const candidates=S.nations.map((n,i)=>i).filter(i=>i!==P && S.nations[i].alive && X.sent['goods'+i]==null)
      .sort((a,b)=>(S.flow?.[a]?.oil||0)-(S.flow?.[b]?.oil||0) || op(G,b,P)-op(G,a,P));
    for(const i of candidates) if(tradeRequest(G,i)) {X.sent['goods'+i]=S.t; X.today++; break;}
  }
  // standing business, about once a week each: peace feelers, trade, warnings on the border
  if (day % 7 === P % 7) {
    for (const e of enemiesOf(G, P)) { const s = stanceOn(G, e); if ((s.ratio > 1.4 || S.nations[e].ww > 40) && !S.offers?.some(o => o.from === e && o.type === 'peace')) { offer(G, e, 'peace', `Our war exhaustion stands at ${Math.round(S.nations[e].ww||0)}%. We propose peace along the current lines, without reparations.\n— ${cap(office(G, e))}`); break; } }
    const cand = []; for (let j = 0; j < W.N; j++) if (j !== P && S.nations[j].alive && !atWar(G, j, P) && op(G, j, P) > 45 && !hasTreaty(G, j, P, 'trade')) cand.push(j);
    if (cand.length) { const j = cand[day % cand.length]; if (!S.offers?.some(o => o.from === j && o.type === 'trade')) offer(G, j, 'trade', `Would you sign a trade agreement? Each country can gain up to 3% in daily income before modifiers. No transfer of territory is requested.\n— ${cap(office(G, j))}`); }
    for (const j of neighborsOf(G, P)) { if (!atWar(G, j, P) && op(G, j, P) < -55 && S.nations[j].alive) { say(G, j, `nb${day}:${j}`, 'Our border talks have stalled. Are you prepared to offer a non-aggression pact? We will consider a package that addresses our security concerns.'); break; } }
  }
}
