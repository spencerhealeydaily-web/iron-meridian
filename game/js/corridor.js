// Display geometry only. Distances, ownership and the gate remain campaign data.
// Both source towns round to the west of the simplified border. Keep them
// distinct and retain the raw coordinates for geography review.
export const bridge=[[935,685.4],[934.4,685.5],[933.75,685.6],[933,685.7]];
export const north=[[948.5,634],[948.9,644],[951,654],[950.5,659.5],[948,663],[943,666],[940,675],[937,679],...bridge];
export const coast=[[935,685.4],[939,684],[943,684.7],[950.4,681.1],[957,682.5]];
export function alignBanks(W){
  const towns=W.towns||[];
  if(W.provinces[994]?.n!=='Texas'||W.provinces[996]?.n!=='Tamaulipas')return towns;
  return towns.map(t=>{
    const known=t[0]==='Laredo' ? [994,996].includes(t[5]) : t[0]==='Nuevo Laredo' && t[5]===996;
    if(!known)return t;
    const row=t.slice(),us=t[0]==='Laredo';
    [row[1],row[2]]=us?bridge[0]:bridge.at(-1);
    if(us)row[5]=994;
    return row;
  });
}
export function pathBetween(map,from,to){
  const a=map.routePoint(null,from),b=map.routePoint(null,to);
  if(map.G.W.provinces[994]?.n==='Texas'&&((from===994&&to===996)||(from===996&&to===994))){
    const path=[...north.slice(1),[931.6,692],[929,703],[933,719]];
    return [a,...(from===994?path:path.reverse()),b];
  }
  return [a,b];
}
export function along(points,fraction){
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let d=Math.max(0,fraction)*lengths.reduce((a,b)=>a+b,0);
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i]&&lengths[i])return {index:i,point:points[i].map((v,j)=>v+(points[i+1][j]-v)*d/lengths[i])};
    d-=lengths[i];
  }
  return {index:points.length-2,point:points.at(-1)};
}
export function onward(map,a,path,fraction=0){
  return path.flatMap((p,i)=>{
    const leg=pathBetween(map,i?path[i-1]:a.loc,p);
    return leg.slice(i||a.path[0]!==p?1:along(leg,fraction).index+1);
  });
}
