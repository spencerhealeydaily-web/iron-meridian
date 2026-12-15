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
export function districtURL(type,level,q) {
  const k=type==='rail'?'infra':type;
  const region=level===1 && local.has(k) && family(q);
  const prefix=region && region!=='america'?region+'_':'';
  return 'assets/districts/'+prefix+k+'_'+level+'.webp';
}
