// Saved per-operation authority. Merely viewing a legacy operation is pure.
// Existing movement remains valid on handoff; only future autonomous local
// assignments are suppressed by Tactical control or a review hold.
export const LEVELS=['Presidential','Operational','Tactical'];
export const DEFAULT_LIMITS={loss:0,reinforcement:'ask',withdrawal:'review'};
export const controlOf=r=>r.control||{level:'Operational',limits:DEFAULT_LIMITS};
export const strength=group=>group.reduce((n,a)=>n+a.u.reduce((s,u)=>s+Math.max(0,u.hp),0),0);
export function ensureControl(r,group){
  return r.control??={level:'Operational',limits:{...DEFAULT_LIMITS},baseline:strength(group),held:false};
}
export function operationHolds(S,a,p){
  const r=(S.assaults||[]).find(r=>r.ended==null&&r.dest===p&&r.owner===a.o&&r.ids.includes(a.id));
  if(!r)return false;
  const c=controlOf(r);
  return c.level==='Tactical'||!!c.held;
}
export function controlEvent(S,r,group){
  const c=ensureControl(r,group),loss=c.baseline?Math.max(0,Math.round(100*(1-strength(group)/c.baseline))):0;
  const contact=group.some(a=>a.loc===r.dest||a.path.at(-1)===r.dest);
  const reason=!contact?'contact':c.limits.loss&&loss>=c.limits.loss?'loss':
    group.some(a=>(a.sup??1)<.35)?'supply':null;
  if(!reason){c.condition=null;return null;}
  if(c.condition===reason)return null;
  c.condition=reason;
  const evidence=reason==='contact'?'No assigned formation is at or en route to the objective.':
    reason==='loss'?'Committed formation strength has fallen '+loss+'% from authorization. Limit: '+c.limits.loss+'%.':
    'An assigned formation reports supply below 35%.';
  return c.alert={reason,evidence,at:S.t,due:S.t+6,
    action:c.level!=='Tactical'&&c.limits.withdrawal==='automatic'?'withdraw':'hold'};
}
