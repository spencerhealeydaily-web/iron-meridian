import assert from 'node:assert/strict';
import {borderFixture} from './attackFixture.mjs';
import {newArmy} from '../game/js/state.js';
import {localOrders} from '../game/js/localOrders.js';
import {sites} from '../game/js/territory.js';
import {localStreet,streetLink} from '../game/js/streets.js';

function scene(p,kind,types){
  const {G,S,o}=borderFixture();
  const list=sites(G,p);
  const idx=k=>list.findIndex(s=>s.kind===k);
  const target=idx(kind),gate=idx('transport');
  assert.ok(target>=0 && gate>=0);
  const group=types.map(type=>{
    const a=newArmy(S,o,p,[type]);
    a.site=gate;
    return a;
  });
  // Model a change in the street graph between calls, independent of the build UI.
  const works={};
  S.boroughs??={};
  S.boroughs[p]={...S.boroughs[p],works};
  const close=k=>{works[k]={type:'block',hp:4}};
  const order=preview=>localOrders(G,p,list,group,'flank',target,preview);
  const preview=()=>{
    const before=structuredClone(group),msg=order(true);
    assert.deepEqual(group,before);
    return msg;
  };
  const route=(a,to=target)=>localStreet(G,p,a,list,to);
  return {group,list,close,preview,route,confirm:()=>order(false),target};
}

{
  const {group,list,close,preview,route,confirm,target}=scene(994,'city',['infantry','armor']);
  const old=preview(),normal=route(group[1]);
  assert.match(old,/via /);
  const closed=streetLink(...normal.path.slice(-2));
  close('city');
  assert.equal(confirm(),undefined); // Confirm directly against the changed network.
  const fresh=preview(),detour=route(group[1]);
  assert.match(fresh,/via /);
  assert.notEqual(fresh,old);
  assert.ok(Number.isFinite(detour.length) && detour.length>normal.length);
  assert.ok(!detour.path.slice(1).some((pt,i)=>streetLink(detour.path[i],pt)===closed));
  for(const a of group)assert.equal(a.priority.i,target);
  const via=group[1].priority.via;
  const wing=group[1];
  for(const leg of [route(wing,via),route({...wing,site:via})]){
    assert.ok(Number.isFinite(leg.length));
    assert.ok(!leg.path.slice(1).some((pt,i)=>streetLink(leg.path[i],pt)===closed));
  }
  assert.ok(fresh.includes('via '+list[via].name+' ('));
  assert.ok(!old.includes('via '+list[via].name+' ('));
  console.log('BE-3 detour PASS |',old,'=>',fresh);
}
{
  const {group,close,preview,route,confirm,target}=scene(2230,'ward8',['armor','armor']);
  close('ward8');
  for(const a of group)a.priority={p:2230,i:a.site,order:'reserve'};
  const before=structuredClone(group);
  assert.match(preview(),/via /);
  close('ward10');
  // Lead still has a route, but the wing can no longer enter at a valid angle.
  assert.ok(Number.isFinite(route(group[0]).length));
  assert.ok(group[0].site!==target);
  const failure=confirm(); // No intervening refresh after the second closure.
  assert.match(failure,/No open approach/);
  assert.deepEqual(group,before);
  assert.equal(preview(),failure);
  console.log('BE-3 blocked flank PASS |',failure,'Group unchanged.');
}
