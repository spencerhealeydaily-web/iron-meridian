// The original place determines the landscape even after military occupation.
import {family} from './architecture.js';
const states={
  Alaska:'taiga', Hawaii:'tropics', California:'bay', Washington:'pine', Oregon:'pine',
  Arizona:'desert',Nevada:'desert','New Mexico':'adobe',Utah:'desert',Colorado:'alpine',
  Montana:'pine',Wyoming:'alpine',Idaho:'pine',Texas:'river',Kansas:'plains',Nebraska:'plains',
  Oklahoma:'plains',Iowa:'plains','South Dakota':'plains','North Dakota':'plains',
  Minnesota:'pine',Wisconsin:'river',Michigan:'pine',Illinois:'river',Indiana:'plains',
  Ohio:'river',Missouri:'river',Kentucky:'savannahUS',Arkansas:'river',Tennessee:'river',
  Louisiana:'river',Mississippi:'savannahUS',Alabama:'river',Georgia:'savannahUS',
  Florida:'tropics','South Carolina':'savannahUS','North Carolina':'river',Virginia:'savannahUS',
  'West Virginia':'pine',Pennsylvania:'river','New York':'harbor',Vermont:'pine',
  'New Hampshire':'pine',Maine:'harbor',Massachusetts:'harbor',Connecticut:'river',
  'Rhode Island':'harbor','New Jersey':'river',Delaware:'harbor',Maryland:'harbor',
  'District of Columbia':'washington',Guam:'tropics',Tinian:'tropics','Puerto Rico':'tropics','Saint Croix':'tropics'
};
function choices(q){
  const {c,n,coast,lat=0,lon=0,t={}}=q;
  const [jungle=0,forest=0,farm=0,grass=0,sand=0,tundra=0,ice=0]=t.lc||[];
  const high=t.e>1000 || t.sl>8;
  if(c==='USA' && Object.hasOwn(states,n))return [states[n]];
  if(c==='CAN'&&n==='Ontario')return ['ottawa'];
  if(c==='AUS'&&n==='Australian Capital Territory')return ['canberra'];
  if(c==='CAN'){
    if(n==='British Columbia')return ['pine'];
    if(/Yukon|Nunavut|Northwest/.test(n))return ['taiga'];
    if(/Alberta|Saskatchewan|Manitoba/.test(n))return ['plains','pine'];
    return coast?['harbor','pine','river']:['river','pine'];
  }
  if(Math.abs(lat)>65||tundra+ice>35&&Math.abs(lat)>52)return ['taiga'];
  if(c==='NLD')return ['canal'];
  if(c==='CHE')return high?['alpine']:['valley','alpine'];
  if(c==='EGY')return ['arid'];
  if(c==='AUS')return sand>20||!coast?['desert','plains']:lat>-23?['tropics','bay']:['bay','river','plains'];
  if(c==='NZL')return high?['alpine']:['pine','river'];
  if(c==='MEX')return coast&&lat<22?['tropics','adobe']:lat>25?['adobe','desert']:['adobe','andes'];
  if(c==='ARG'&&lat< -35)return high?['alpine']:['plains','steppe'];
  if(c==='CHL'&&lat< -36)return ['pine','alpine'];
  if(c==='FRA'&&lat<45&&lat>41&&lon>2&&coast)return ['med'];
  if(c==='RUS'&&lat>58)return ['taiga','pine'];
  if(c==='NOR'&&high)return ['alpine','pine'];
  if(c==='BTN'||c==='NPL'||/Tibet|Xizang|Himachal|Uttarakhand|Kashmir|Sikkim/.test(n))return ['himalaya'];
  switch(family(q)){
    case 'north':case 'east':
      if(high)return ['alpine','valley'];
      if(lat>55&&forest>40)return ['pine','baltic','valley'];
      if(c==='BEL'||c==='DNK'||c==='DEU'&&lat>51)return ['canal','baltic','valley'];
      return ['valley','baltic'];
    case 'med':
      if(coast)return ['med'];
      if(sand>25)return ['arid'];
      return high?['valley','alpine']:['valley','baltic'];
    case 'maghreb':
      if(coast&&/^(ARE|BHR|KWT|OMN|QAT|SAU)$/.test(c))return ['gulf'];
      return coast&&lat>32?['med','arid']:['arid'];
    case 'persia':case 'steppe':return high?['steppe','himalaya']:sand>20?['arid','steppe']:['steppe'];
    case 'china':case 'korea':case 'japan':
      if(coast)return ['coast'];
      return lat<27?['delta','east']:['east'];
    case 'india':
      if(c==='BGD')return ['delta','india'];
      if(high&&lat>28)return ['himalaya'];
      if(sand>28)return ['india','arid'];
      return lat<18&&coast?['india','tropics']:['india'];
    case 'southeast':case 'pacific':
      if(c==='SGP')return ['coast'];
      return coast?['delta','coast','tropics']:['delta','east'];
    case 'guinea':case 'sahel':case 'highland':
      if(sand>30||lat>14)return ['sahel'];
      if(jungle>35||forest>48)return ['africa','savanna'];
      if(high)return ['savannaEast','savanna'];
      return ['savanna',lat>10?'sahel':'savannaEast'];
    case 'brazil':case 'mexico':case 'andes':
      if(high)return ['andes','adobe'];
      if(coast)return ['tropics'];
      return jungle>40?['africa','delta']:['adobe','river'];
  }
  if(sand>30)return ['arid'];
  if(Math.abs(lat)<24)return coast?['tropics']:['delta'];
  return high?['alpine']:['valley'];
}
const assigned=new WeakMap(),mirrors=new WeakMap(),ready=new WeakSet();
export function mirrorScene(q){
  if(q.n==='District of Columbia')return false;
  return mirrors.get(q)??(q.n!=='Texas'&&!!(q.id%2));
}
function seed(q){
  let s=2166136261;
  for(const ch of q.c+'|'+q.n+'|'+q.id)s=Math.imul(s^ch.charCodeAt(0),16777619);
  return s>>>0;
}
export function terrainType(q){
  if(assigned.has(q))return assigned.get(q);
  const list=choices(q);
  return list[seed(q)%list.length];
}
// Assign restricted regions first, then minimize matching borders among
// equally plausible landscapes. Opening order and save state do not matter.
export function distributeScenes(provinces){
  if(ready.has(provinces))return;
  ready.add(provinces);
  const rows=provinces.filter(q=>q.c&&q.t).map(q=>({q,list:choices(q),rank:seed(q)}));
  rows.sort((a,b)=>a.list.length-b.list.length||(b.q.nb?.length||0)-(a.q.nb?.length||0)||a.rank-b.rank);
  for(const {q,list,rank} of rows){
    const neighbors=(q.nb||[]).map(i=>assigned.get(provinces[i]));
    const count=k=>neighbors.filter(x=>x===k).length;
    const i=rank%list.length;
    const best=list.slice(i).concat(list.slice(0,i)).sort((a,b)=>count(a)-count(b))[0];
    assigned.set(q,best);
    mirrors.set(q,q.n!=='Texas'&&!!(q.id%2));
  }
  // Locally improve the two orientations of the chosen landscape. A flip
  // only ever happens when it reduces the number of identical borders.
  for(let pass=0;pass<6;pass++){
    let changed=false;
    for(const {q} of rows){
      if(q.n==='Texas')continue;
      let gain=0;
      for(const i of q.nb||[]){
        const other=provinces[i];
        if(assigned.get(other)===assigned.get(q))
          gain+=mirrors.get(other)===mirrors.get(q)?1:-1;
      }
      if(gain>0){mirrors.set(q,!mirrors.get(q));changed=true;}
    }
    if(!changed)break;
  }
}
