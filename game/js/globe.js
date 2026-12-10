// A globe you can turn: a flat map image wrapped onto a sphere by a WebGL shader (orthographic view), plus the maths
// to place things on it and to find what is under the pointer. Used for the Earth's globe view (map.js) and for the
// planets of the Frontier (frontview.js). Without WebGL it reports itself unavailable and the flat maps stay.
const D2R = Math.PI / 180;
// the Natural Earth projection the Earth map is drawn in (as d3.geoNaturalEarth1().fitWidth(4000, Sphere))
export const NE = { scale: 731.1585762806722, tx: 2000, ty: 1039.9930178162865 };
export function neRaw(l, p) { const p2 = p * p, p4 = p2 * p2; return [l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))), p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))]; }
export function neInvert(x, y) { let p = y, i = 25, d; do { const p2 = p * p, p4 = p2 * p2; p -= d = (p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4))) - y) / (1.007226 + p2 * (0.015085 * 3 + p4 * (-0.044475 * 7 + 0.028874 * 9 * p2 - 0.005916 * 11 * p4))); } while (Math.abs(d) > 1e-6 && --i > 0); const p2 = p * p; return [x / (0.8707 + p2 * (-0.131979 + p2 * (-0.013791 + p2 * p2 * p2 * (0.003971 - 0.001529 * p2)))), p]; }
// Earth world map coordinates <-> longitude/latitude in degrees
export const earthToLL = (x, y) => { const [l, p] = neInvert((x - NE.tx) / NE.scale, -(y - NE.ty) / NE.scale); return [l / D2R, p / D2R]; };
export const llToEarth = (lon, lat) => { const [x, y] = neRaw(lon * D2R, lat * D2R); return [x * NE.scale + NE.tx, -y * NE.scale + NE.ty]; };
// A flattened globe: like an orthographic view, but a point at angle c from the centre sits at r·sin(F·c)/F, so the
// disc shows more than a hemisphere (out to 90°/F) and the land near its edge is less squashed. F = 1 would be a
// true orthographic globe. o = { cx, cy, r, lon0, lat0 } (degrees); r is the scale at the centre and the disc's
// radius is r / F (discR). project returns [sx, sy, z]; z > 0 is the visible side.
export const FLAT = 0.72;
export const discR = o => o.r / FLAT;
export function project(o, lon, lat) {
  const l = (lon - o.lon0) * D2R, p = lat * D2R, p0 = o.lat0 * D2R; const X = Math.cos(p) * Math.sin(l), Y = Math.sin(p), Z = Math.cos(p) * Math.cos(l);
  const y = Y * Math.cos(p0) - Z * Math.sin(p0), z = Y * Math.sin(p0) + Z * Math.cos(p0);
  const c = Math.acos(Math.max(-1, Math.min(1, z))), sc = Math.sin(c); const k = sc > 1e-9 ? Math.sin(FLAT * c) / FLAT / sc : 1;
  return [o.cx + o.r * X * k, o.cy - o.r * y * k, Math.cos(FLAT * c)];
}
export function invert(o, sx, sy) {
  let x = (sx - o.cx) / o.r, y = -(sy - o.cy) / o.r; const rho = Math.hypot(x, y); if (rho * FLAT >= 1) return null;
  const c = Math.asin(rho * FLAT) / FLAT; if (rho > 1e-9) { const k = Math.sin(c) / rho; x *= k; y *= k; }
  const z = Math.cos(c); const p0 = o.lat0 * D2R;
  const Y = y * Math.cos(p0) + z * Math.sin(p0), Z = -y * Math.sin(p0) + z * Math.cos(p0); let lon = o.lon0 + Math.atan2(x, Z) / D2R; lon = ((lon + 540) % 360) - 180; return [lon, Math.asin(Math.max(-1, Math.min(1, Y))) / D2R];
}
const VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
const FS = `precision highp float;
uniform sampler2D tex, det; uniform vec4 dbox; uniform float hasDet; uniform vec2 c; uniform float r, lon0, lat0, dpr, proj, holo; uniform vec3 ne; uniform vec2 sz; uniform vec3 glow;
const float F = ${FLAT.toFixed(4)};
void main(){
  vec2 p = (gl_FragCoord.xy / dpr); p.y = sz.y - p.y; vec2 d = (p - c) / r; float rho = length(d); float e = rho * F;
  if (e >= 1.0) { float a = smoothstep(1.12, 1.0, e); gl_FragColor = vec4(glow * a * 0.55, a * 0.55); return; }
  float cc = asin(e) / F; vec2 dd = rho > 1e-6 ? d * (sin(cc) / rho) : d; float z = cos(cc); float x = dd.x, y = -dd.y; float zs = cos(F * cc); /* zs: how far from the edge, for shading */ float Y = y * cos(lat0) + z * sin(lat0); float Z = -y * sin(lat0) + z * cos(lat0);
  float lon = lon0 + atan(x, Z); float lat = asin(clamp(Y, -1.0, 1.0)); lon = mod(lon + 3.14159265, 6.2831853) - 3.14159265;
  vec2 uv;
  if (proj < 0.5) { uv = vec2((lon + 3.14159265) / 6.2831853, (1.5707963 - lat) / 3.14159265); }
  else { float p2 = lat * lat; float p4 = p2 * p2; float X = lon * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
    float YY = lat * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4))); uv = vec2((X * ne.x + ne.y) / 4000.0, (-YY * ne.x + ne.z) / 2080.0); }
  vec4 col = texture2D(tex, uv);
  if (hasDet > 0.5 && proj > 0.5) { // a sharper picture of the part in view, where we have one
    vec2 w = vec2(uv.x * 4000.0, uv.y * 2080.0); for (int i = -1; i <= 1; i++) { vec2 q = vec2(w.x + float(i) * 4000.0, w.y); if (q.x >= dbox.x && q.x <= dbox.z && q.y >= dbox.y && q.y <= dbox.w) { col = texture2D(det, (q - dbox.xy) / (dbox.zw - dbox.xy)); } } }
  if (col.a < 0.05) col = vec4(0.02, 0.06, 0.10, 1.0);
  float shade = 0.42 + 0.58 * pow(zs, 0.6); float rim = pow(1.0 - zs, 3.0);
  vec3 o = col.rgb * shade + glow * rim * (holo > 0.5 ? 0.9 : 0.45);
  gl_FragColor = vec4(o, 1.0);
}`;
export class Globe {
  constructor() {
    this.cv = document.createElement('canvas'); let gl = null; try { gl = this.cv.getContext('webgl', { premultipliedAlpha: false, alpha: true, preserveDrawingBuffer: true }); } catch { } this.gl = gl; if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr); this.pr = pr; } catch (e) { this.gl = null; return; }
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(this.pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.dtex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.dtex); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.u = {}; for (const n of ['det', 'dbox', 'hasDet', 'tex', 'c', 'r', 'lon0', 'lat0', 'dpr', 'proj', 'holo', 'ne', 'sz', 'glow']) this.u[n] = gl.getUniformLocation(this.pr, n);
  }
  get ok() { return !!this.gl; }
  // put the globe's canvas on the page, under another canvas of the same size
  mount(id, under) { if (this.cv.parentNode) return; this.cv.id = id; this.cv.className = 'globe-gl'; under.parentNode.insertBefore(this.cv, under); this.dom = true; }
  // box = [x0, y0, x1, y1] in Earth map units; null drops the detail
  setDetail(img, box) { const gl = this.gl; if (!gl) return; this.dbox = box; this.detV = (this.detV || 0) + 1; if (!img) return; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.dtex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.activeTexture(gl.TEXTURE0); this.detV = (this.detV || 0) + 1; }
  setTexture(img) { const gl = this.gl; if (!gl) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); this.texV = (this.texV || 0) + 1; }
  // draw the globe into this.cv (w x h CSS pixels); returns the canvas
  render(w, h, dpr, o, opts = {}) {
    const gl = this.gl; if (!gl) return null; const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    const key = [W, H, o.cx, o.cy, o.r, o.lon0, o.lat0, this.texV, this.detV, opts.earth].join(','); if (this.dom && key === this.lastKey) return this.cv; this.lastKey = key; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const u = this.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.dtex); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.tex, 0); gl.uniform1i(u.det, 1); const db = opts.earth && this.dbox; gl.uniform1f(u.hasDet, db ? 1 : 0); gl.uniform4f(u.dbox, db ? db[0] : 0, db ? db[1] : 0, db ? db[2] : 1, db ? db[3] : 1); gl.uniform2f(u.c, o.cx, o.cy); gl.uniform1f(u.r, o.r); gl.uniform1f(u.lon0, o.lon0 * D2R); gl.uniform1f(u.lat0, o.lat0 * D2R); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.proj, opts.earth ? 1 : 0); gl.uniform1f(u.holo, opts.holo ? 1 : 0);
    gl.uniform3f(u.ne, NE.scale, NE.tx, NE.ty); gl.uniform2f(u.sz, w, h); const g = opts.glow || [0.45, 0.75, 1]; gl.uniform3f(u.glow, g[0], g[1], g[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return this.cv;
  }
}
const inst = {}; export const globe = (name = 'main') => (inst[name] ||= new Globe());
