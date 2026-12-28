// Recurring commercial freight between established solar settlements.
// Freight uses an assigned transport (and optional escort), campaign time,
// purchased goods and actual hostile fleets; no income is credited before delivery.
import {addLog} from './state.js';
import { BODIES, travel, power } from './cosmos.js';
const C=G=>G.S.cos;
const DAY=24;
const cargoPrices={ice:.012,metal:.018,rare:.03,he3:.025};
const ships=()=>({transport:0,lander:0,warship:0,torch:0});
const site=(G,id)=>C(G)?.sites.find(s=>s.id===id);
const fleet=(G,o,b)=>C(G)?.fleets.find(f=>f.o===o && f.at===b && !f.dest);
const active=(G,o,s)=>s && s.lvl>0 && (s.o===o || (s.o>=0 && G.allied(o,s.o) && !G.atWar(o,s.o)));
export const tradeRoutes=(G,o)=> (C(G)?.tradeRoutes||[]).filter(r=>r.o===o);
export function tradeQuote(G,o,from,to){
  const a=site(G,from),b=site(G,to);
  if(!a||!b||a.b===b.b||!cargoPrices[a.r]||!BODIES[a.b]||!BODIES[b.b]||BODIES[a.b].dyn||BODIES[b.b].dyn)return null;
  const units=Math.max(4,Math.min(24,a.lvl*8));
  const days=travel(G,o,a.b,b.b);
  if(!Number.isFinite(days))return null;
  const cost=units*cargoPrices[a.r]+.025*days;
  const gross=units*cargoPrices[a.r]*(b.r===a.r?1.15:2.15)+.025*days;
  return {units,goods:a.r,cost,gross,days};
}
export function tradeProblem(G,o,from,to,escort=false){
  const a=site(G,from),b=site(G,to),q=tradeQuote(G,o,from,to);
  if(!q||!a||a.o!==o||!active(G,o,a)||!active(G,o,b))return 'Needs an owned producing settlement and a friendly destination on another solar world';
  if(tradeRoutes(G,o).length>=12)return 'Twelve shipping contracts already active';
  if(tradeRoutes(G,o).some(r=>r.from===from&&r.to===to))return 'This shipping lane is already active';
  const f=fleet(G,o,a.b);
  if(!f?.ships.transport)return 'Needs an idle transport in orbit at the origin';
  if(escort&&!f.ships.warship&&!f.ships.torch)return 'Needs an idle escort ship at the origin';
  if(!(G.S.nations[o]?.money>=q.cost))return 'Not enough money to load cargo';
  return null;
}
function depart(G,r){
  const a=site(G,r.from),b=site(G,r.to);
  if(a?.o!==r.o||!active(G,r.o,b)){r.status='paused';r.reason='Settlement access lost';return false;}
  const q=tradeQuote(G,r.o,r.from,r.to);const n=G.S.nations[r.o];
  if(!q||!n?.alive||n.money<q.cost){r.status='paused';r.reason='Insufficient freight budget';return false;}
  n.money-=q.cost;r.cargo=q;r.spent+=q.cost;r.status='outbound';r.t0=G.S.t;r.eta=G.S.t+q.days*DAY;r.reason=null;return true;
}
export function startTradeRoute(G,o,from,to,escort=false){
  const why=tradeProblem(G,o,from,to,escort);if(why)return {ok:false,msg:why};
  const K=C(G),a=site(G,from),b=site(G,to),f=fleet(G,o,a.b);
  const e=escort?(f.ships.torch?'torch':'warship'):null;
  f.ships.transport--;if(e)f.ships[e]--;
  if(!Object.values(f.ships).some(n=>n>0))K.fleets.splice(K.fleets.indexOf(f),1);
  const r={id:K.next++,o,from,to,a:a.b,b:b.b,escort:e,status:'paused',spent:0,earned:0,delivered:0,lost:0,cargo:null};
  (K.tradeRoutes ||= []).push(r);depart(G,r);
  return {ok:true,msg:'Shipping lane established. Freight dispatched.',id:r.id};
}
function release(G,r){
  const K=C(G);const where=r.a;
  let f=fleet(G,r.o,where);
  if(!f)K.fleets.push(f={id:K.next++,o:r.o,at:where,dest:null,eta:0,ships:ships(),order:null});
  f.ships.transport=(f.ships.transport||0)+1;if(r.escort)f.ships[r.escort]=(f.ships[r.escort]||0)+1;
  K.tradeRoutes.splice(K.tradeRoutes.indexOf(r),1);
}
export function stopTradeRoute(G,o,id){
  const r=tradeRoutes(G,o).find(x=>x.id===id);if(!r)return {ok:false,msg:'No such shipping lane'};
  if(r.status==='paused'){release(G,r);return {ok:true,msg:'Contract ended and ships returned to fleet.'};}
  r.stop=true;return {ok:true,msg:'Contract will end when the convoy returns.'};
}
export function dailyTrade(G){
  const K=C(G);for(const r of [...(K.tradeRoutes||[])]){
    const n=G.S.nations[r.o];if(!n?.alive){K.tradeRoutes.splice(K.tradeRoutes.indexOf(r),1);continue;}
    if(r.status==='paused'){if(r.stop)release(G,r);else depart(G,r);continue;}
    if(G.S.t<r.eta)continue;
    if(r.status==='outbound'){
      const dest=site(G,r.to),q=r.cargo;let delivered=q.units,reason='';
      if(!active(G,r.o,dest)){delivered=0;reason='Destination access lost';}
      else {
        const hostile=K.fleets.filter(f=>f.at===r.b&&!f.dest&&G.atWar(r.o,f.o)&&power(f)>0).sort((a,b)=>power(b)-power(a));
        const protection=r.escort==='torch'?30:r.escort?10:0;
        if(hostile.length){
          const threat=hostile.reduce((v,f)=>v+power(f),0);
          const risk=Math.min(.85,threat/(threat+protection+20));
          if(G.rnd()<risk){const lost=Math.max(1,Math.ceil(q.units*(protection >= threat ? .25 : .5)));delivered-=lost;reason='Piracy: '+lost+' cargo units seized';const thief=G.S.nations[hostile[0].o];if(thief?.alive)thief.money+=q.gross*lost/q.units*.5;}
        }
      }
      const proceeds=q.gross*delivered/q.units;n.money+=proceeds;r.earned+=proceeds;r.delivered+=delivered;r.lost+=q.units-delivered;r.last=reason||'Cargo delivered';
      if(r.o===G.S.player)addLog(G.S,'econ','Space freight: '+r.last+' ('+delivered+'/'+q.units+').');
      r.status='returning';r.t0=G.S.t;r.eta=G.S.t+q.days*DAY;r.cargo=null;
    }else if(r.status==='returning'){
      if(r.stop||site(G,r.from)?.o!==r.o){release(G,r);continue;}
      depart(G,r);
    }
  }
}
