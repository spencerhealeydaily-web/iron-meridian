import assert from 'node:assert/strict';
import {startBridge,walkBridge,nearbyStation,bridgeStations} from '../game/js/flagshipRoom.js';
let p=startBridge();assert.equal(nearbyStation(p),null);
p=walkBridge(p,0,-500);assert(p.y>338,'central hologram blocks movement');
p=walkBridge(p,-224,0);p=walkBridge(p,0,-152);assert.equal(nearbyStation(p)?.id,'sys');
let q=walkBridge(startBridge(),1000,0);assert(q.x<=730);
for(const s of bridgeStations)assert.equal(nearbyStation({x:s.approach[0],y:s.approach[1]})?.id,s.id);
assert.equal(walkBridge(p,NaN,0),p);console.log('Flagship movement, furniture collision and console reach: OK');
