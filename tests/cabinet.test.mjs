import assert from 'node:assert/strict';
import {decide,cardsTick,cabinetReview,needsMeeting,DECK} from '../game/js/cards.js';
const n={alive:true,stab:70,money:10,gov:{blocs:{labor:60,business:40}}};
const G={S:{player:0,t:2,nations:[n],log:[],flow:[{money:1}],cards:{open:[],n:0,next:1000,made:0}}};
function offer(k){
  const c={k,id:++G.S.cards.n,...DECK.find(d=>d.k===k).make(G),exp:G.S.t+12};
  G.S.cards.open.push(c);return c;
}
const c=offer('protest');
assert.ok(needsMeeting(c,1));assert.ok(!needsMeeting(c,0));
const review=cabinetReview(G,c,1);
assert.equal(review.turn(0,'proceed').stage,0);
assert.equal(review.turn(0,'What are the risks?').stage,1);
assert.equal(review.turn(1,'reconsider').cancel,true);
assert.equal(review.turn(1,'proceed').stage,2);
assert.equal(n.stab,70);
assert.ok(decide(G,c.id,1).ok);assert.equal(n.stab,67);
assert.ok(!decide(G,c.id,1).ok);
G.S=structuredClone(G.S);
G.S.t=49;cardsTick(G);assert.equal(G.S.nations[0].stab,67);
G.S.t++;cardsTick(G);cardsTick(G);
assert.equal(G.S.nations[0].stab,64);assert.equal(G.S.nations[0].gov.blocs.labor,49);
const debt=offer('loan');decide(G,debt.id,0);G.S.flow[0].money=4;
G.S.t+=48;cardsTick(G);assert.equal(G.S.nations[0].money,12);
offer('flood');G.S.t+=12;cardsTick(G);assert.ok(G.S.cards.pending[0].auto);
console.log('Cabinet review, refusal, delayed public reaction, debt and timeout OK');
