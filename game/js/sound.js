// Sound hooks. Synthesized effects share the master volume with the office controls.
// Muted by default; the player turns it on in the menu (or with M). Settings live in localStorage.
// Call sfx(name) from anywhere; unknown names and muted state are no-ops.

const KEY = 'im-sound';
const st = (() => { try { return { on: false, vol: 0.6, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { on: false, vol: 0.6 }; } })();
let ac = null, master = null, noise = null;
const last = {}; // per-sound throttle timestamps

function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } }
function ctx() {
  if (ac) return ac;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ac = new AC(); master = ac.createGain(); master.gain.value = st.on ? st.vol * 0.5 : 0; master.connect(ac.destination);
  const len = ac.sampleRate * 1.5; noise = ac.createBuffer(1, len, ac.sampleRate); const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return ac;
}

export const sound = {
  get on() { return st.on; }, get vol() { return st.vol; },
  setOn(v) { st.on = !!v; save(); if(master) master.gain.value = st.on ? st.vol * .5 : 0; if (st.on) { ctx(); ac?.resume?.(); sfx('click'); } ambience.sync(); },
  setVol(v) { st.vol = Math.max(0, Math.min(1, v)); save(); if (master) master.gain.value = st.on ? st.vol * 0.5 : 0; },
};

// ---- building blocks ----
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(type, f0, f1, t, dur, peak = 0.3) {
  const o = ac.createOscillator(); const g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, 0.008, peak, dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function hiss(t, dur, peak, lp, hp = 20, q = 0.7) {
  const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(lp, t); f.Q.value = q;
  const h = ac.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; const g = ac.createGain(); env(g, t, 0.005, peak, dur);
  s.connect(h).connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05); return f;
}

const FX = {
  traffic(t){ hiss(t,7.5,.052,480,80);const f=hiss(t+1.7,3,.075,850,140);f.frequency.exponentialRampToValueAtTime(280,t+4.7); },
  vent(t){ hiss(t,7.5,.045,350,65);hiss(t+3,.26,.015,3200,1200); },
  shoe(t) { tone("sine",113,52,t,.105,.17); hiss(t,.085,.065,1400,120); },
  passing(t) { tone("sine",93,50,t,.12,.068); hiss(t,.09,.03,1120,90); },
  steps(t) {
    for(const [delay,volume] of [[.26,.045],[.56,.085],[.84,.12]]) {
      tone('sine',105,51,t+delay,.17,volume); hiss(t+delay,.14,volume*.6,1150,100);
    }
  },
  knock(t) {
    for(const delay of [0,.19]) { tone('sine',160,83,t+delay,.13,.37); hiss(t+delay,.07,.16,970,180); }
  },
  paper(t) {
    for(const delay of [0,.08,.17]) hiss(t+delay,.21,.038,5500,1300,.65);
  },
  phone(t) {
    for(const f of [440,480]) tone('sine',f,f,t,.42,.09);
  },
  click(t) { tone('triangle', 1800, 1200, t, 0.04, 0.08); },
  order(t) { tone('square', 880, 880, t, 0.05, 0.05); tone('square', 1320, 1320, t + 0.07, 0.06, 0.05); hiss(t, 0.16, 0.03, 4000, 1500); },
  build(t) { tone('triangle', 520, 520, t, 0.08, 0.12); tone('triangle', 780, 780, t + 0.09, 0.12, 0.12); },
  error(t) { tone('sawtooth', 220, 180, t, 0.16, 0.07); },
  battle(t) { tone('sine', 90, 40, t, 0.5, 0.5); hiss(t, 0.45, 0.25, 600); },
  gunfire(t) { for (let i = 0; i < 4; i++) { const u = t + i * (0.05 + Math.random() * 0.07); hiss(u, 0.06, 0.08 + Math.random() * 0.06, 1800 + Math.random() * 1200, 200); } },
  shelling(t) { tone('sine', 70, 35, t, 0.35, 0.25); hiss(t + 0.01, 0.3, 0.12, 400); },
  victory(t) { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, t + i * 0.11, 0.22, 0.14)); },
  defeat(t) { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f, t + i * 0.16, 0.3, 0.13)); },
  war(t) { tone('sawtooth', 110, 110, t, 0.9, 0.12); tone('sawtooth', 165, 165, t, 0.9, 0.08); tone('sine', 55, 50, t, 1.1, 0.3); },
  capture(t) { tone('triangle', 660, 660, t, 0.08, 0.1); tone('triangle', 990, 990, t + 0.08, 0.16, 0.1); },
  alert(t) { tone('square', 740, 740, t, 0.12, 0.06); tone('square', 740, 740, t + 0.2, 0.12, 0.06); },
  siren(t) { const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); for (let i = 0; i < 3; i++) { o.frequency.linearRampToValueAtTime(880, t + i * 0.9 + 0.45); o.frequency.linearRampToValueAtTime(420, t + i * 0.9 + 0.9); } env(g, t, 0.05, 0.08, 2.6); o.connect(g).connect(master); o.start(t); o.stop(t + 2.8); },
  nuke(t) { tone('sine', 60, 22, t, 2.6, 0.7); const f = hiss(t, 3, 0.45, 900, 20); f.frequency.exponentialRampToValueAtTime(120, t + 3); hiss(t, 0.25, 0.3, 5000, 800); },
};
// minimum gap between repeats, ms
const GAP = { gunfire: 260, shelling: 700, battle: 1500, click: 40, capture: 400, alert: 1500 };

export function sfx(name) {
  if (!st.on || !FX[name]) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  const now = performance.now(); if (now - (last[name] || 0) < (GAP[name] ?? 120)) return; last[name] = now;
  if (!ctx()) return; if (ac.state === 'suspended') ac.resume?.();
  try { FX[name](ac.currentTime + 0.01); } catch (e) { console.warn('sfx', name, e); }
}

// ---- War-room ambience: a slow, quiet generated pad (minor chords through a soft filter, changing every ~9 s).
// Plays while sound is on and ambience is on (Menu). No audio files.
let amb = null;
const CHORDS = [[110, 130.81, 164.81], [98, 123.47, 146.83], [87.31, 110, 130.81], [82.41, 98, 123.47]]; // Am, G, F, Em (low)
export const ambience = {
  get on() { return st.amb !== false; },
  set(v) { st.amb = !!v; save(); this.sync(); },
  sync() {
    const want = st.on && st.amb !== false;
    if (want && !amb && ctx()) {
      const g = ac.createGain(); g.gain.value = 0.0001; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 0.6;
      const lfo = ac.createOscillator(); const lg = ac.createGain(); lfo.frequency.value = 0.05; lg.gain.value = 180; lfo.connect(lg).connect(f.frequency); lfo.start();
      f.connect(g).connect(master);
      const osc = []; for (let i = 0; i < 6; i++) { const o = ac.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.detune.value = (i % 2 ? 7 : -7); const og = ac.createGain(); og.gain.value = 0.16; o.connect(og).connect(f); o.start(); osc.push(o); }
      let k = 0; const step = () => { const c = CHORDS[k++ % CHORDS.length]; const t = ac.currentTime; osc.forEach((o, i) => o.frequency.setTargetAtTime(c[i % 3] * (i >= 3 ? 2 : 1), t, 2.5)); };
      step(); const timer = setInterval(step, 9000);
      g.gain.setTargetAtTime(0.09, ac.currentTime, 3);
      amb = { g, osc, lfo, timer };
    } else if (!want && amb) {
      const a = amb; amb = null; clearInterval(a.timer); a.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.6);
      setTimeout(() => { for (const o of a.osc) try { o.stop(); } catch { } try { a.lfo.stop(); } catch { } }, 2500);
    }
  },
};
