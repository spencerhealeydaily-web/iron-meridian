import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildWorld,createGame,newArmy,packState,unpackState} from '../game/js/state.js';
import {makeG,declareWar,moveArmy,tick,armyDomain,transfer} from '../game/js/sim.js';
import {tickFronts} from '../game/js/territory.js';
const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
const S=createGame(W,'USA',414),G=makeG(W,S),o=S.player,mex=W.cidx.MEX,p=W.provinces.find(q=>q.n==='Texas').id;
const sources=W.edges[p].filter(e=>!e.sea&&e.to<W.P&&S.prov.o[e.to]===o).map(e=>e.to);
assert(sources.length>=2);
S.armies=[];S.prov.o[p]=mex;declareWar(G,o,mex);
const columns=[];
for(const from of sources){
 const a=newArmy(S,o,from,['infantry','infantry']);
 if(moveArmy(G,a,p).ok&&a.path.length===1&&a.path[0]===p){
   a.prog=W.edges[from].find(e=>e.to===p).km-.001;columns.push(a);
 }else S.armies=S.armies.filter(x=>x!==a);
 if(columns.length===2)break;
}
assert.equal(columns.length,2);
const [a,b]=columns,defender=newArmy(S,mex,p,['infantry']);
defender.site=1;defender.priority={p,i:1};
const pre=await packState(S),cancelled=makeG(W,await unpackState(pre));
const cancelledB=cancelled.S.armies.find(x=>x.id===b.id),cancelledA=cancelled.S.armies.find(x=>x.id===a.id),origin=cancelledB.loc;
assert(moveArmy(cancelled,cancelledB,origin).ok);assert.equal(cancelledB.path.length,0);tick(cancelled);
assert.equal(cancelledA.loc,p);assert.equal(cancelledB.loc,origin);assert(cancelled.S.fronts[p]);
assert.equal(cancelled.S.prov.o[p],mex);
tick(G);assert.equal(a.loc,p);assert.equal(b.loc,p);assert.equal(a.site,1);assert.equal(b.site,1);
const f=S.fronts[p];assert(f);assert.equal(f.sites[1].kind,'transport');assert.equal(S.prov.o[p],mex);
assert(G.btl.has(p));assert.equal(S.armies.filter(x=>x.id===a.id||x.id===b.id).length,2);
assert.equal(Object.keys(S.fronts).filter(k=>+k===p).length,1);
// Remove the defensive column in the fixture; subsequent conquest uses
// the actual unattended city resolver and the same single province front.
S.armies=S.armies.filter(x=>x.id!==defender.id);
for(let hour=0;hour<500&&S.prov.o[p]!==o;hour++){S.t++;tickFronts(G,armyDomain,transfer);}
assert.equal(S.prov.o[p],o);assert(!S.fronts[p]);
assert.equal(S.day.own.filter(x=>x[0]===p&&x[2]===o).length,1);
const after=S.prov.gdp[p];for(let i=0;i<6;i++){S.t++;tickFronts(G,armyDomain,transfer)}
assert.equal(S.prov.gdp[p],after);assert.equal(S.day.own.filter(x=>x[0]===p&&x[2]===o).length,1);
console.log('Two directions, one strategic gate/front/battle, cancelled second march, automatic occupation and once-only ownership passed');
