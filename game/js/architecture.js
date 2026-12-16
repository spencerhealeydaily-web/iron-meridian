import { drawNeighborhood, settlementClimate } from './landscape.js';
import { BLD_ORDER } from "./data.js";
import { getB } from "./state.js";

// Visual families follow the original geography, never the current occupier.
// Local overrides take precedence over country defaults.
export const families = {
  america:'USA CAN AUS NZL',
  med:'ALB CYN CYP ESP GRC HRV ISR ITA LBN MLT MNE PRT TUR',
  north:'AUT BEL CHE CZE DEU DNK EST FIN FRA GBR IRL ISL LUX LVA LTU NLD NOR POL SWE',
  east:'ARM BGR BIH BLR GEO HUN KOS MDA MKD ROU RUS SRB SVK SVN UKR',
  maghreb:'ARE BHR DJI DZA EGY IRQ JOR KWT LBY MAR OMN QAT SAH SAU SOM SOL SYR TUN YEM',
  china:'CHN TWN',
  korea:'KOR PRK',
  japan:'JPN',
  india:'BGD BTN IND KAS LKA NPL PAK',
  southeast:'BRN IDN KHM LAO MMR MYS PHL SGP THA TLS VNM',
  sahel:'BFA MLI MRT NER SDN SEN TCD',
  guinea:'BEN CAF CIV CMR COD COG CPV GAB GHA GIN GMB GNB GNQ LBR NGA SLE STP TGO',
  highland:'AGO BDI BWA COM ERI ETH KEN LSO MDG MOZ MUS MWI NAM RWA SDS SWZ TZA UGA ZAF ZMB ZWE',
  brazil:'ATG BHS BRA CUB DMA DOM GRD GUY HTI JAM LCA SUR TTO VEN',
  mexico:'ARG BLZ CHL COL CRI GTM HND MEX NIC PAN PRY SLV URY',
  andes:'BOL ECU PER',
  persia:'AFG AZE IRN',
  steppe:'KAZ KGZ MNG TJK TKM UZB',
  pacific:'FJI FSM KIR PLW PNG SLB TON VUT WSM'
};
const byCode = new Map(Object.entries(families).flatMap(([name,codes])=>codes.split(' ').map(c=>[c,name])));
// Some overseas regions have generic names such as Nord and Sud.
// Use coordinates for those regions and exact names elsewhere.
const provinceFamilies = {
  USA: {Hawaii:'pacific', Guam:'pacific', Tinian:'pacific', 'Puerto Rico':'brazil', 'Saint Croix':'brazil'},
  GBR: {Dhekelia:'med', 'Cayman Islands':'brazil'},
  NZL: {Niue:'pacific'},
  CHN: {Xinjiang:'steppe', 'Inner Mongol':'steppe'},
  RUS: {Buryat:'steppe', Tuva:'steppe', Kalmyk:'steppe', 'Gorno-Altay':'steppe'},
  IDN: {Papua:'pacific', 'Papua Barat':'pacific'},
  ITA: {'Trentino-Alto Adige':'north'},
};
export function family(q) {
  if (!q) return 'america';
  const override = provinceFamilies[q.c]?.[q.n];
  if (override) return override;
  if (q.c === 'FRA') {
    if (q.lat < 44 && q.lat > 40) return 'med';
    if (q.lat > -25 && q.lat < 0 && Math.abs(q.lon) > 120) return 'pacific';
    if (q.lat > -25 && q.lat < 0 && q.lon > 40 && q.lon < 60) return 'highland';
  }
  if ((q.c === 'FRA' || q.c === 'NLD') && q.lat > 0 && q.lat < 25 && q.lon < -45) return 'brazil';
  if (q.c === 'NGA' && q.lat > 10) return 'sahel';
  if (['CHL','COL','ARG'].includes(q.c) && q.t?.e > 1500) return 'andes';
  return byCode.get(q.c);
}
const local = new Set(['town','hall','capital','farm','industry','infra']);
// Dense painted districts replace the single civic building at map scale.
// Keep village art in small places and use geography rather than ownership.
export function cityModel(q,s,tier) {
  if(!s.settlement && s.kind!=='town' && s.kind!=='city') return null;
  const region=family(q);
  const cold=settlementClimate(q)==='cold';
  const major=s.settlement==='city' || s.population>=250000 ||
    (!s.settlement && s.kind==='city' && tier>=2);
  if(cold && (q.t?.lc?.[5]>20 || Math.abs(q.lat)>=65) && !major) return 'arctic';
  if(q.c==='CHE' || q.c==='AUT' && q.t?.e>900) return 'alpine';
  if(q.c==='USA' && region==='america' && !major) return 'mainstreet';
  if(!major && tier<2) return null;
  if(q.c==='ISR') return 'metro';
  if(q.c==='PAK' || q.c==='BGD') return 'persian';
  return ({
    america:'metro',north:'europe',east:'europe',med:'latin',
    maghreb:'desert',china:'eastern',japan:'eastern',korea:'eastern',
    india:'india',southeast:'tropical',sahel:'africa',guinea:'africa',
    highland:'africa',brazil:'latin',mexico:'latin',andes:'latin',
    persia:'persian',steppe:'persian',pacific:'tropical'
  })[region]||null;
}

export function districtURL(type,level,q) {
  if(type.startsWith('city_')) return 'assets/districts/'+type+'.webp';
  const k=type==='rail'?'infra':type;
  if(k==='hospital' && level===1 && q) {
    const region=family(q);
    const clinic=({korea:'japan',steppe:'east',persia:'maghreb'})[region]||region;
    if(clinic) return 'assets/districts/'+clinic+'_clinic.webp';
  }
  if(!BLD_ORDER.includes(k)) level=1;
  const region=level===1 && local.has(k) && family(q);
  const prefix=region && region!=='america'?region+'_':'';
  return 'assets/districts/'+prefix+k+'_'+level+'.webp';
}

// An active front stores the tier at which the site was created. For a fresh
// site, use the same building and population data as the economy.
export function siteTier(G,p,s) {
  if (s.tier) return Math.max(1,Math.min(3,s.tier));
  const {S}=G;
  const level=k=>Math.max(1,Math.min(3,getB(S,p,k)||1));
  if (s.settlement) {
    const population=s.population||0;
    return Math.min(3,(population>=500000?3:population>=75000?2:1)+(level('infra')===3?1:0));
  }
  if (s.kind==='city') {
    const pop=S.prov.pop[p];
    return Math.max(level('infra'),pop>=5e6?3:pop>=1e6?2:1);
  }
  if (s.kind==='town' || s.kind==='resource' || (s.kind==='economy' && s.art!=='industry')) return level('infra');
  return BLD_ORDER.includes(s.art)?level(s.art):1;
}

const tierNames={
  steelmill:['Steel mill','Steel works','Integrated steel mill'],
  munitions:['Munitions factory','Munitions works','Munitions complex'],
  hospital:['Community hospital','General hospital','Regional medical center'],
  industry:['Workshop','Factory','Industrial complex'],
  infra:['Rail station','Rail junction','Logistics hub'],
  port:['Harbor','Commercial port','Naval port'],
  fort:['Outpost','Garrison','Stronghold'],
  town:['Market village','Market town','Regional city']
};

export function districtName(G,p,s) {
  // Keep actual city names even when their art is a small town.
  if (s.settlement || s.kind==='city') return s.name;
  return tierNames[s.art]?.[siteTier(G,p,s)-1] || s.name;
}

// Each footprint has one landmark. Surroundings grow on the cached terrain
// canvas so a warehouse, house or tower never hides the primary sprite.
export function districtLayers(s,tier) {
  const key=s.art;
  const urban=s.settlement || s.kind==='city' || s.kind==='town';
  // The regional clinic remains visible as its campus gains support buildings.
  const level=key==='hospital' || !BLD_ORDER.includes(key)?1:tier;
  return [[key,level,0,0,urban ? .83 : key==='hospital' ? .76+.06*tier : .89]];
}

// The caller adds selection, flags and progress bars separately. Use image
// aspect ratios since the regional sprites and common models differ in shape.
export function drawDistrict(ctx,view,s,p,x,y,width,tier=siteTier(view.G,p,s)) {
  const province=view.G.W.provinces[p];
  const model=cityModel(province,s,tier);
  if(model) {
    const image=view.bImg('city_'+model,1,province);
    if(image.naturalWidth && image.naturalHeight) {
      const density=Math.min(1,Math.log10(1+(s.population||0)/60000)/1.6);
      const span=Math.min(.82,.54+.065*tier+.085*density);
      const w=width*span,h=Math.min(width*.75,w*image.naturalHeight/image.naturalWidth);
      if(width>90 && ctx.canvas) drawNeighborhood(ctx,view.G,p,s,tier,x,y,width,true);
      ctx.save();
      ctx.fillStyle='rgba(31,27,15,.22)';
      ctx.beginPath();
      ctx.ellipse(x+w*.035,y-h*.36,w*.48,h*.31,0,0,Math.PI*2);
      ctx.fill();
      ctx.drawImage(image,x-w/2,y-h,w,h);
      ctx.restore();
      return true;
    }
  }
  if(width>=72 && ctx.canvas) {
    const scale=drawNeighborhood(ctx,view.G,p,s,tier,x,y,width);
    y-=width*.255*(1-scale);
    width*=scale;
  }
  let painted=false;
  for (const [key,level,dx,rise,size] of districtLayers(s,tier)) {
    const image=view.bImg(key,level,province);
    if (!image.naturalWidth || !image.naturalHeight) continue;
    if (!painted) {
      ctx.save();
      ctx.fillStyle='rgba(25,20,10,.20)';
      ctx.beginPath();
      ctx.ellipse(x+width*.015,y-width*.13,width*.39,width*.091,-.05,0,Math.PI*2);
      ctx.fill();
      ctx.restore();
      painted=true;
    }
    const scale=width*Math.min(size/image.naturalWidth,(.78-rise)/image.naturalHeight);
    const w=image.naturalWidth*scale, h=image.naturalHeight*scale;
    ctx.drawImage(image,x+dx*width-w/2,y-rise*width-h,w,h);
  }
  return painted;
}
