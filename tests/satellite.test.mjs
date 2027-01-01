import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {alignBanks,along,pathBetween,onward} from '../game/js/corridor.js';
import {buildWorld} from '../game/js/state.js';
for(const name of ['map','cityCamera','boroughView','localcity','strategicmap']){
  const src=readFileSync('game/js/'+name+'.js','utf8');
  assert.doesNotMatch(src,/surveyURL|gibs\.earthdata|earth\.webp|satellite\.js/);
}
assert.ok(!existsSync('game/data/earth.webp'));
const W=buildWorld(JSON.parse(readFileSync('game/data/world.json')));
const towns=alignBanks(W);
assert.deepEqual(W.towns.find(row=>row[0]==='Laredo').slice(1,3),[934,685.5]);
assert.equal(W.towns.find(row=>row[0]==='Laredo')[5],994);
assert.equal(towns.find(t=>t[0]==='Laredo')[5],994);
assert.equal(towns.find(t=>t[0]==='Nuevo Laredo')[5],996);
const map={G:{W},routePoint:(_,i)=>[W.provinces[i].x,W.provinces[i].y]};
const north=pathBetween(map,994,996);
assert.deepEqual(north,pathBetween(map,996,994).reverse());
assert.equal(pathBetween(map,2236,994).length,2);
assert.deepEqual(along(north,0).point,north[0]);
assert.deepEqual(onward(map,{loc:994,path:[996]},[996],.99),[north.at(-1)]);
console.log('Local renderer, corrected banks and reversible convoy path passed');
