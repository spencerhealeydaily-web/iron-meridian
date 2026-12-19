import {parcelsFor} from './parcels.js';
// Coordinates are pixels in each 1536 × 1024 aerial scene. The first 13
// entries match the persistent borough slots (gate last). Road junctions
// follow. Only named connections carry traffic, including river crossings.
const plans={
  river:{
    sites:[[750,382],[530,265],[980,212],[1080,762],[232,97],[1324,107],[535,814],[1360,473],[462,426],[1244,360],[1307,602],[690,670],[846,916]],
    junctions:[[403,383],[409,651],[487,899],[846,597],[950,449],[890,330],[745,267],[538,407],[930,777],[1155,695],[1442,402],[1112,435],[201,379],[110,348],[345,480],[404,762],[870,680],[650,531],[1210,227],[942,282],[511,198],[360,609],[680,886],[1037,722]],
    streets:[[26,25,13,27,34,14,28,15,35,12],[13,20,30,16,17,18,19,33,13],[18,32,31],[17,24,23],[31,23],[16,29,21,36,22,24],[14,30],[21,12],[22,21],[28,35]],
    access:[16,33,32,36,26,31,28,23,20,24,22,29,21]
  },
  valley:{
    sites:[[775,407],[462,330],[1120,360],[480,678],[209,133],[1366,137],[1097,691],[407,523],[305,800],[1199,524],[1374,626],[981,787],[777,893]],
    junctions:[[754,646],[594,469],[654,560],[920,541],[954,469],[809,312],[929,192],[1103,139],[666,819],[902,822],[222,835],[315,599],[316,495],[530,561],[585,724],[1003,626],[1185,677],[1290,580],[1205,882],[1335,255],[230,262],[308,139],[344,59],[856,22],[1080,28],[1036,332],[1239,411],[1072,839]],
    streets:[[12,21,13,15,14,18,19,20,32],[21,22,12],[21,23,24,25,14],[15,26,27,21],[13,16,17,18],[13,22,40,31,29,28,16],[29,30,39,32],[17,38,39],[33,34,35,36,37,20],[24,26]],
    access:[15,14,38,27,34,32,29,24,23,30,30,40,21]
  },
  arid:{
    sites:[[770,386],[427,290],[1103,303],[512,681],[254,153],[1331,126],[1050,713],[346,465],[159,719],[1331,476],[1188,588],[828,212],[778,888]],
    junctions:[[766,674],[592,549],[464,515],[521,348],[596,169],[885,145],[1090,190],[1224,326],[1090,489],[958,546],[240,416],[187,441],[79,488],[284,830],[392,822],[624,856],[738,810],[886,839],[951,626],[1172,606],[1456,494],[1269,411],[305,276],[402,210],[765,748],[1296,551],[689,212]],
    streets:[[12,29,37,13,14,15,16,17,18,19,20,21,22,13],[15,23,24,25,26,27,28,29,30,12],[13,31,32,38,33,34,20],[24,35,36,16],[36,17],[17,39,18],[21,32]],
    access:[13,16,20,14,36,19,31,15,25,38,32,39,29]
  },
  coast:{
    sites:[[768,368],[484,287],[1145,317],[464,614],[260,132],[1350,111],[911,621],[1202,480],[244,482],[921,245],[1226,731],[655,573],[781,894]],
    junctions:[[784,778],[682,683],[552,573],[494,448],[593,321],[752,217],[926,299],[1045,403],[988,559],[842,682],[321,656],[308,471],[242,301],[103,221],[584,827],[949,848],[1081,738],[1070,560],[1318,476],[1188,263],[1096,158],[762,841],[353,170],[408,324],[541,518],[1158,856],[1405,825],[1346,623],[514,773]],
    streets:[[12,34,13,14,15,37,16,17,18,19,20,21,22,13],[26,25,24,23,41,27,34,28,38,39,40,31,30,29,28],[21,30,31],[20,32],[19,33,32],[25,35,36,17],[37,23],[29,40]],
    access:[22,36,32,15,35,33,21,30,24,19,29,14,34]
  }
};
import {layouts} from './surveyPlans.js';
export {terrainType,distributeScenes} from './regionArt.js';
export const surveyURL=name=>'assets/aerial/'+name+(plans[name]?'.png':'.webp');
export const aerialTypes=[...Object.keys(plans),...Object.keys(layouts)];
export function aerialPlan(name,mirror=false){
  const source=plans[name]||layouts[name];
  const {streets,access}=source;
  const points=source.sites.concat(source.junctions).map(([x,y])=>[mirror?1536-x:x,y]);
  const {kit,parcels}=parcelsFor(name,mirror);
  for(const [i,p] of Object.entries(parcels))points[i]=[p.x,p.y];
  const sites=points.slice(0,13);
  const links=points.map(()=>[]);
  for(const line of streets)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    links[a].push(b);links[b].push(a);
  }
  function route(a,b){
    const start=access[a],end=access[b],dist=points.map(()=>Infinity),prev=[],todo=new Set([start]);
    dist[start]=0;
    while(todo.size){
      const u=[...todo].reduce((v,k)=>dist[k]<dist[v]?k:v);
      if(u===end)break;
      todo.delete(u);
      for(const v of links[u]){
        const d=dist[u]+Math.hypot(points[v][0]-points[u][0],points[v][1]-points[u][1]);
        if(d>=dist[v])continue;
        dist[v]=d;prev[v]=u;todo.add(v);
      }
    }
    if(!Number.isFinite(dist[end]))throw Error('Unconnected aerial site');
    const path=[b];
    for(let k=end;k!=null;k=prev[k])path.unshift(k);
    path.unshift(a);
    return path.filter((k,i)=>!i||path[i-1]!==k).map(k=>points[k]);
  }
  return {name,mirror,kit,parcels,sites,route,streets:streets.map(line=>line.map(i=>points[i]))};
}
