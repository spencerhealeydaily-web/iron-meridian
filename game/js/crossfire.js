// Use the last street actually travelled, including any forced detour.
export function bearing(path) {
  const [x,y]=path.at(-2), [tx,ty]=path.at(-1);
  return Math.atan2(y-ty,x-tx);
}

export function crossfire(a,b) {
  if(!a?.street || !b?.street || a.street===b.street)return 0;
  // Old saves have street identifiers but no angles.
  if(!Number.isFinite(a.angle)||!Number.isFinite(b.angle))return .2;
  const dot=Math.cos(a.angle-b.angle);
  if(dot<=-.5+1e-9)return .35;
  return dot<=Math.SQRT1_2+1e-9 ? .2 : 0;
}
