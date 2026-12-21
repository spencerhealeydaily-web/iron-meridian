import {UNITS} from './data.js';
// A regional instruction only constrains automatic local maneuvers. It never
// dispatches an army, crosses a border, or replaces an explicit player order.
export const mandates={guard:'Protect gate and Capitol',hold:'Hold current sectors'};
export function assignCommand(G,a,mandate){
  const {S,W}=G,p=a?.loc;
  if(!a||a.o!==S.player||p>=W.P||!S.armies.includes(a)||!a.gen||a.path.length||a.prog||
      !a.u.length||a.u.some(u=>['naval','air'].includes(UNITS[u.t].cls))||S.prov.o[p]!==a.o)return false;
  const commands=S.regional??={};
  if(mandate==='clear'){delete commands[p];return true;}
  if(!Object.hasOwn(mandates,mandate))return false;
  commands[p]={id:a.id,name:a.gen.name,mandate,at:S.t};
  return true;
}
export function reviewRegions(G,notify){
  const {S,W}=G;
  for(const [key,m] of Object.entries(S.regional||{})){
    const p=+key,forces=S.armies.filter(a=>a.o===S.player&&a.loc===p&&a.u.length);
    const lead=forces.find(a=>a.id===m.id&&a.gen?.name===m.name);
    const expired=!lead||lead.path.length||lead.prog||S.prov.o[p]!==S.player;
    const conflict=forces.find(a=>a.priority?.p===p&&(
      m.mandate==='hold'?a.priority.i!==a.site:
      !['city','transport'].includes(S.fronts[p]?.sites[a.priority.i]?.kind)&&!!S.fronts[p]));
    const short=forces.find(a=>(a.sup??1)<.5);
    const issue=expired?'Command vacated':conflict?'Conflicting order for #'+conflict.id:
      short?'Supply shortage for #'+short.id:S.nations[S.player].ammo<=0?'Ammunition exhausted':'';
    if(expired)delete S.regional[p];
    if(issue&&issue!==m.issue){
      notify({p,speaker:m.name,title:W.provinces[p].n+' · '+issue,
        source:'Regional command',confidence:'confirmed',
        report:issue+'. Standing instruction was “'+mandates[m.mandate]+'”.',
        advice:expired?'Assign a local replacement from Army details.':conflict?'Your explicit order takes priority. Review local orders or release the mandate.':'Inspect supply gaps in the Logistics terminal.',
        risk:expired?'Automatic command has resumed.':'No replacements or withdrawals will be ordered without you.'});
    }
    m.issue=issue;
  }
}
