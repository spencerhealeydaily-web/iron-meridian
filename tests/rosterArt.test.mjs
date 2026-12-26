import assert from 'node:assert/strict';
import fs from 'node:fs';
import {UNITS} from '../game/js/data.js';
import {ART,unitSprite,rosterUnits} from '../game/js/art.js';
const roster=JSON.parse(fs.readFileSync(new URL('../game/data/units.json',import.meta.url),'utf8'));
ART.roster=roster;
const expected={swarm:'drone_swarm',bridging:'bridging_unit',crane:'crane_rig',ropeway:'ropeway_rig'};
for(const [type,id] of Object.entries(expected)){
  assert.ok(UNITS[type],type);assert.equal(unitSprite(type).id,id);
}
for(const id of [...Object.values(expected),'anti_aircraft_infantry','mortar','amphibious_assault_ship']){
 const u=unitSprite(id);assert.ok(u&&!u.placeholder,id);assert.ok(rosterUnits(u.category).includes(u));
 const png=fs.readFileSync(new URL('../game/'+u.image,import.meta.url));
 assert.equal(png.subarray(1,4).toString(),'PNG',id);assert.equal(png.readUInt32BE(16),u.width,id);assert.equal(png.readUInt32BE(20),u.height,id);
 assert.ok(u.width>=512&&u.anchor.every(x=>x>=0&&x<=1),id);assert.ok([4,6].includes(png[25]),id+' alpha channel');
}
for(const [type,id] of Object.entries(roster.gameTypes)){assert.ok(roster.units[id],type);assert.ok(fs.existsSync(new URL('../game/'+roster.units[id].image,import.meta.url)),id)}
console.log('Seven original roster sprites, alpha channels, dimensions and four game-type mappings OK');
