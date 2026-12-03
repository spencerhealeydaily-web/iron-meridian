// Projects a global equirectangular shaded-relief image into the game's map grid.
// Usage: node build_relief.mjs <world.json> <out lonlat.bin>
// Writes Float32 [lon, lat] (NaN outside the globe) for every map pixel (w x h of world.json);
// build_relief.py samples the image with it. Same projection as build_map.mjs.
import fs from 'fs';
import * as d3 from 'd3-geo';
const [,, worldPath, outPath] = process.argv;
const { w, h } = JSON.parse(fs.readFileSync(worldPath));
const proj = d3.geoNaturalEarth1().fitWidth(w, { type: 'Sphere' });
const buf = new Float32Array(w * h * 2);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const ll = proj.invert([x + 0.5, y + 0.5]); const i = (y * w + x) * 2;
  const ok = ll && Math.abs(ll[0]) <= 180 && Math.abs(ll[1]) <= 90 && (() => { const b = proj(ll); return Math.abs(b[0] - x - 0.5) < 0.6 && Math.abs(b[1] - y - 0.5) < 0.6; })();
  buf[i] = ok ? ll[0] : NaN; buf[i + 1] = ok ? ll[1] : NaN;
}
fs.writeFileSync(outPath, Buffer.from(buf.buffer));
console.log('grid', w, h);
