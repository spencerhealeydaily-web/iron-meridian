// Use a local checkout of the last release, never a player's save directory.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
async function build(root){
 const load=name=>import(pathToFileURL(resolve(root,'game/js/'+name+'.js')));
 const state=await load('state'),sim=await load('sim'),territory=await load('territory');
 const W=state.buildWorld(JSON.parse(readFileSync(resolve(root,'game/data/world.json'))));
 return {...state,...sim,...territory,W};
}
assert.ok(process.argv[2],'Supply baseline checkout');
const old=await build(process.argv[2]),next=await build('.');
const s=old.createGame(old.W,'USA',678),g=old.makeG(old.W,s);
old.declareWar(g,s.player,old.W.cidx.MEX);
const p=996,f=s.fronts[p]=old.newFront(g,p),i=f.sites.findIndex(x=>x.name==='Laredo');
assert.ok(i>0);
const a=old.newArmy(s,s.player,p,['infantry']);
a.site=i;a.priority={p,i,order:'reserve'};
f.sites[i].owner=s.player;
f.sites[i].progress=.375;
const backup=await old.packState(s);
async function restore(build,bytes,name){
 const game=build.makeG(build.W,await build.unpackState(bytes));
 const site=game.S.fronts[p].sites[i];
 assert.equal(site.name,name);
 assert.equal(site.progress,.375);
 assert.equal(game.S.armies.length,s.armies.length);
 assert.deepEqual(game.S.armies.find(x=>x.id===a.id).priority,a.priority);
 assert.deepEqual(game.S.prov.o,s.prov.o);
 return game.S;
}
const migrated=await restore(next,backup,'Nuevo Laredo');
await restore(next,await next.packState(migrated),'Nuevo Laredo');
const restored=await restore(old,backup,'Laredo');
await restore(next,await old.packState(restored),'Nuevo Laredo');
console.log('Pre-upgrade backup, migration, reload, baseline restore and second upgrade passed');
