// Condition is stored by stable district identity, independent of who owns
// the province or whether its tactical view is currently open.
import {facilitySiteKind} from './facilityCatalog.js';
export const districtKey=kind=>facilitySiteKind(({government:'city',communications:'lab',power:'renew',base:'military'})[kind]||kind);
export const structuralDamage=(S,p,kind)=>Math.max(0,Math.min(100,S.damage?.[p]?.structures?.[districtKey(kind)]||0));
export const structurallyClosed=(S,p,kind)=>structuralDamage(S,p,kind)>=70;
export function hitStructure(record,kind,amount=6){
  const structures=record.structures??={};const key=districtKey(kind);
  structures[key]=Math.min(100,(structures[key]||0)+amount);
}
export function repairStructures(record,hours=1){
  for(const [kind,damage] of Object.entries(record.structures||{})){
    const remaining=Math.max(0,damage-hours);
    if(remaining)record.structures[kind]=remaining;else delete record.structures[kind];
  }
  return Object.keys(record.structures||{}).length===0;
}
