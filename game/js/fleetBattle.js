// Saved, player-visible snapshots of actual simulated fleet encounters.
// Reporting latency is in campaign hours, independent of display animation.
const countShips = ships => Object.values(ships || {}).reduce((sum, n) => sum + (Number.isFinite(n) ? Math.max(0, n) : 0), 0);
export const battleSide = (owner, ships, branch = false) => ({ owner, count: countShips(ships), branch });
export function recordFleetBattle(store, viewer, place, t, delay, before, after) {
  if (!before.some(side => side.owner === viewer && !side.branch) || before.length < 2) return;
  const sides = before.map((side, i) => ({ owner: side.owner, branch: side.branch, start: side.count, remaining: after[i]?.count ?? side.count }));
  const reports = (store.fleetReports ||= []).filter(r => r.seen + 48 >= t);
  const event = { viewer, place, t, seen: t + Math.max(0, delay), sides };
  const duplicate = reports.findIndex(r => r.viewer === viewer && r.place === place && r.t === t);
  if (duplicate >= 0) reports[duplicate] = event; else reports.push(event);
  store.fleetReports = reports.slice(-4096);
}
export function visibleFleetBattles(store, viewer, time) {
  const byPlace = new Map();
  for (const report of store?.fleetReports || []) {
    if (report.viewer !== viewer || report.seen > time || report.seen + 48 < time) continue;
    const previous = byPlace.get(report.place);
    if (!previous || previous.t < report.t) byPlace.set(report.place, report);
  }
  return [...byPlace.values()];
}
// A deliberately schematic visualization: the animation represents the recorded
// engagement, not a simulated position or future outcome. No game state is changed.
export function drawFleetBattle(ctx, x, y, event, viewer, now, reducedMotion = false) {
  const own = event.sides.filter(s => !s.branch && s.owner === viewer);
  const enemy = event.sides.filter(s => s.branch || s.owner !== viewer);
  const total = group => group.reduce((sum, side) => sum + side.remaining, 0);
  const left = total(own), right = total(enemy);
  const phase = reducedMotion ? 0.5 : (now % 1200) / 1200;
  ctx.save();
  ctx.translate(x, y - 48);
  ctx.fillStyle = 'rgba(2,10,20,.92)'; ctx.fillRect(-52, -16, 104, 36);
  ctx.strokeStyle = '#e0a877'; ctx.strokeRect(-52, -16, 104, 36);
  ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#e9e4cc'; ctx.fillText(event.seen > event.t ? 'FLEET REPORT' : 'FLEET BATTLE', 0, -5);
  ctx.fillStyle = '#8ed6ff'; ctx.fillText('OUR ' + left, -29, 10);
  ctx.fillStyle = '#ff9c86'; ctx.fillText('FOE ' + right, 29, 10);
  for (const [dir, n, color] of [[1, left, '#8ed6ff'], [-1, right, '#ff9c86']]) {
    if (!n) continue;
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(-dir * 15, 4); ctx.lineTo(-dir * 25, 0); ctx.lineTo(-dir * 25, 8); ctx.closePath(); ctx.fill();
    ctx.fillRect(-dir * (13 - phase * 13), 3, 3, 1.5);
  }
  ctx.restore();
}
