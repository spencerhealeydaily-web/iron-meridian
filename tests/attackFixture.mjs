import fs from 'node:fs';
import {buildWorld,createGame,newArmy} from '../game/js/state.js';
import {makeG} from '../game/js/sim.js';
import {optionsFor} from '../game/js/fieldOrders.js';
import {sites} from '../game/js/territory.js';

export function borderFixture(){
  const W=buildWorld(JSON.parse(fs.readFileSync(new URL('../game/data/world.json',import.meta.url))));
  const S=createGame(W,'USA',678),G=makeG(W,S),o=S.player,mex=W.cidx.MEX;
  const p=W.provinces.find(q=>q.n==='Texas').id;
  const dest=W.edges[p].find(e=>S.prov.o[e.to]===mex).to;
  // Isolate a single border crossing from preplaced regiments.
  S.armies=S.armies.filter(a=>a.loc!==dest&&a.loc!==p);
  const a=newArmy(S,o,p,['infantry','infantry','infantry']);
  const preview=()=>optionsFor(G,[a],dest,sites(G,dest)).find(x=>x.id==='attack');
  return {W,S,G,o,mex,p,dest,a,preview};
}
