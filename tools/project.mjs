// Projects lon/lat pairs into the game's map space (same projection as build_map.mjs).
// stdin: {"w": <map width>, "pts": [[lon, lat], ...]}  stdout: [[x, y], ...]
import * as d3 from 'd3-geo';
let s = ''; process.stdin.on('data', c => s += c).on('end', () => {
  const { w, pts } = JSON.parse(s); const proj = d3.geoNaturalEarth1().fitWidth(w, { type: 'Sphere' });
  process.stdout.write(JSON.stringify(pts.map(p => proj(p))));
});
