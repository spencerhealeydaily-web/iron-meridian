// All buildable facilities share these stable district IDs. Fixed aerial
// surveys intentionally keep the same roof from level 1 through 3.
const entry=(site,placement,effect,occupation)=>({site,placement,effect,occupation,art:'fixed survey',fallback:'district label'});
export const FACILITY_CATALOG={
  industry:entry('economy','Industrial district','Money and steel production','The owner loses industrial output; connected occupants receive partial production.'),
  infra:entry('transport','City gate and rail junction','Movement, logistics and growth','The owner loses the road bonus and occupied route access follows control.'),
  hospital:entry('hospital','Medical district','Care and recovery','Care follows the holder; contested hospitals suspend care.'),
  fort:entry('fort','Fortification footprint','Protection and resistance','Fortification benefit is unavailable to the owner while held by an opponent.'),
  lab:entry('lab','Research campus','Research and communications','The owner loses research/coordination; connected occupants receive partial research.'),
  airbase:entry('airbase','Runway footprint','Aircraft recruitment and basing','Recruitment and secure runway service are denied until recapture or transfer.'),
  port:entry('port','Coastal port only','Naval basing, recruitment and supply','The owner loses naval port access; occupants can connect exports through a held port.'),
  silo:entry('silo','Strategic facility footprint','Strategic platform capacity','The owner loses access to local strategic platforms while the site is contested or occupied.'),
  renew:entry('renew','Energy district','Renewable generation and hospital power','Owner loses generation; hospital power follows secure local control.'),
  steelmill:entry('steelmill','Steelworks footprint','Steel production','Owner loses output; connected occupants receive partial output.'),
  munitions:entry('munitions','Munitions footprint','Domestic munitions capacity','Owner loses production capacity; connected occupants receive partial capacity.'),
};
export const facilityRule=kind=>Object.hasOwn(FACILITY_CATALOG,kind)?FACILITY_CATALOG[kind]:null;
export const facilitySiteKind=kind=>facilityRule(kind)?.site||kind;
