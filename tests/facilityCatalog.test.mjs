import assert from 'node:assert/strict';
import {BUILDINGS,BLD_ORDER} from '../game/js/data.js';
import {FACILITY_CATALOG,facilityRule} from '../game/js/facilityCatalog.js';
import {sites,operates,facilitySite} from '../game/js/territory.js';
import {cityPlan} from '../game/js/cityplan.js';
import {setB} from '../game/js/state.js';
import {canBuild} from '../game/js/sim.js';
import {benefit} from '../game/js/services.js';
const q={id:0,n:'Test Port',c:'TST',coast:true,area:100,nb:[]};
const S={player:0,prov:{o:[0],pop:[100000],b:Array(BLD_ORDER.length).fill(0),q:[[]]},nations:[{alive:true,techs:[]}],fronts:{}};
const G={S,W:{P:1,provinces:[q],edges:[[]],terrain:{cover:['desert','farmland']},codes:['TST']},hasT:()=>false};
assert.deepEqual(Object.keys(FACILITY_CATALOG).sort(),Object.keys(BUILDINGS).sort());
for(const k of BLD_ORDER){
  const rule=facilityRule(k);
  assert(rule.placement&&rule.effect&&rule.occupation&&rule.art&&rule.fallback,k);
  for(let level=1;level<=3;level++){
    setB(S,0,k,level);
    const list=sites(G,0),site=list.find(s=>s.kind===rule.site);
    assert(site,k);assert.equal(site.tier,level,k);
    const point=cityPlan(q).points(list).preview(k);assert(point?.every(Number.isFinite),k);
    assert(benefit(site).length>0,k);
    S.fronts[0]={cityRules:1,sites:list};
    assert.equal(facilitySite(S,0,k),site,k);assert(operates(S,0,k),k);
    site.contested=true;assert(!operates(S,0,k),k);
    site.contested=false;site.owner=1;assert(!operates(S,0,k),k);
    site.owner=0;assert(operates(S,0,k),k);
    delete S.fronts[0];
  }
  setB(S,0,k,0);
  if(BUILDINGS[k].tech){assert.match(canBuild(G,0,0,k),/Needs/);S.nations[0].techs.push(BUILDINGS[k].tech);}
  if(BUILDINGS[k].coast){q.coast=false;assert.match(canBuild(G,0,0,k),/coastline/);q.coast=true;}
  assert.equal(canBuild(G,0,0,k),null,k);
}
assert.equal(canBuild(G,0,0,'unmapped'),'Unknown facility');
console.log('All '+BLD_ORDER.length+' facilities: catalog, tiers, placement, occupation, recovery, tech and coastal restrictions OK');
