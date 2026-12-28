import {family} from './architecture.js';
import {distributeScenes,terrainType,mirrorScene} from './regionArt.js';
// Bespoke replacements must pass tests/seats.test.mjs before entering this registry.
const approved={CAN:{province:'Ontario',scene:'ottawa'},AUS:{province:'Australian Capital Territory',scene:'canberra'},USA:{province:'District of Columbia',scene:'washington'}};
const seats={
 USA:'White House',CHN:'Zhongnanhai',JPN:'Kantei',GBR:'10 Downing Street',FRA:'Élysée Palace',DEU:'Federal Chancellery',
 RUS:'Moscow Kremlin',IND:'South Block',BRA:'Palácio do Planalto',ITA:'Palazzo Chigi',CAN:'Office of the Prime Minister',
 TUR:'Presidential Complex',ESP:'Palacio de la Moncloa',MEX:'Palacio Nacional',ARG:'Casa Rosada',AUS:'Parliament House',
 GRC:'Maximos Mansion',KEN:'State House',EGY:'Presidential Palace',ISR:'Prime Minister’s Office',ZAF:'Union Buildings',
 IDN:'Merdeka Palace',PAK:'Prime Minister’s Office',UKR:'Presidential Office',NLD:'Ministry of General Affairs'
};
export function seat(G,i){
  const {W,S}=G,q=W.provinces[S.nations[i].cap],code=W.codes[i];
  if(!q)return null;
  distributeScenes(W.provinces);
  const scene=terrainType(q),entry=approved[code];
  const bespoke=entry?.province===q.n&&entry?.scene===scene;
  return {scene,bespoke,mirror:mirrorScene(q),place:q.n,title:q.cap&&q.c===code&&seats[code]||'Seat of government'};
}
export function officeFor(code){
  const national={CAN:'ottawa',AUS:'canberra',USA:'office',CHN:'beijing',FRA:'eur0',GBR:'eur1',RUS:'eur2',IND:'world0',JPN:'asia0'};
  const regional={north:'eur3',east:'eur3',maghreb:'world1',india:'world0',brazil:'world2',mexico:'world2',
    andes:'world2',guinea:'world3',sahel:'world3',highland:'world3',southeast:'asia1',med:'asia3'};
  return national[code]||regional[family({c:code})]||'asia2';
}
