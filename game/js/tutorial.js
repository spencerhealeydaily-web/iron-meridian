// The guided tour (browser only). A coach card walks a new player through the screen, highlighting
// each part. Some steps wait for the player to do the thing (click a province, select an army); every
// step can be skipped. Offered once after a first new game, and any time from the Handbook or the Menu.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const TOUR = [
  { title: 'Welcome to War', text: ui => `You lead <b>${esc(ui.natName())}</b> in a real-time world of 186 real nations. There is no victory screen: grow, ally, deter, conquer or keep the peace for as long as you like. This tour takes about three minutes.` },
  { target: '#res', title: 'Your resources', text: () => 'Treasury, troops, steel, oil, uranium, research points and stability, each with its daily change. Hover one for its name. Money pays for everything; stability keeps the country working.' },
  { target: '#clock', title: 'Time', text: () => 'The date is today and the time is US Eastern time. It never speeds up or pauses, and the world keeps going while you are away. A game day of income and research passes every 5 real hours; <b>armies march and fight five times faster</b> than real life.' },
  { target: '#map', title: 'The map', text: () => 'The world is a globe: drag it or use the arrow keys to turn it, and scroll or pinch to zoom. Zoom in for provinces, cities, mountain passes and bridges. Tokens are armies: their plate shows the owner\'s colour and their rim your relationship (gold: yours, green: ally, red: enemy).', pad: -60 },
  { target: '#side', title: 'Your capital', before: ui => ui.tourCapital(), wait: ui => ui.view?.type === 'prov', text: () => '<b>Click any province of yours</b> (the highlighted one is your capital). Its panel opens on the left.', waitText: 'Waiting for you to click a province…' },
  { target: '#side', title: 'Provinces', text: () => 'Here you build (industry, infrastructure, forts, labs, air bases, ports…) and recruit units, which join the province\'s queue. The panel also shows terrain, rivers and bridges.' },
  { target: '#map', title: 'Your armies', before: ui => ui.tourArmy(), wait: ui => ui.view?.type === 'army' || ui.view?.type === 'group', text: () => '<b>Click one of your army tokens</b> to select it.', waitText: 'Waiting for you to select an army…', pad: -60 },
  { target: '#side', title: 'Moving and fighting', text: () => 'Select an army to inspect it. Choose Move or Attack to preview a route, then pick a destination. Escape cancels targeting. Hold stops the army. Right-drag to select several armies. Ground troops secure objectives automatically. You can prioritize one from the army panel. Hostile armies in one province fight every hour. Mountains without roads stop vehicles, unbridged rivers need engineering, and armies far from supply weaken.' },
  { target: '#modes', title: 'Map modes', text: () => 'Recolour the map: diplomatic relations, economy, terrain (with mountains and rivers), your supply reach, and air-defense cover.' },
  { target: '#dockL', title: 'Home affairs', before: ui => ui.close(), text: () => 'On the left, everything at home: the daily brief, your nation and government, the economy, laws, media, security, crime, borders, research and statistics.' },
  { target: '#dock', title: 'The world', before: ui => ui.close(), text: () => 'On the right, everything abroad: diplomacy, world news, the United Nations, incidents, interventions, the military, nuclear weapons, the log, and the Handbook at the bottom with every rule.' },
  { target: '#drawer', title: 'Your nation', before: ui => ui.openTab('nation'), text: () => 'The budget lives here: research, development (growth) and welfare (stability). It also covers debt and credit, energy, population and your development path.' },
  { target: '#drawer', title: 'Research', before: ui => ui.openTab('research'), text: () => 'Buy technologies with research points: no timers. Gold outlines show what you can afford now. Drag and zoom the tree.' },
  { target: '#drawer', title: 'Diplomacy', before: ui => ui.openTab('diplo'), text: () => 'Write to any leader. They answer in their own voice, and with the AI on they decide like real governments. Offer deals of money, goods, provinces, technology and treaties, or impose sanctions and declare war.' },
  { target: '#drawer', title: 'World news', before: ui => ui.openTab('news'), text: () => 'What the world\'s governments are doing, a monthly newspaper, and <b>real-world news</b>: real headlines can shape your world, and your own nation is never changed without your say.' },
  { title: 'You\'re ready', before: ui => ui.openTab(null), text: () => 'Everything else is in the <b>Handbook</b> (book icon at the bottom right), searchable. Menu has saves, sound and the calendar. Good luck: the world is already moving.' },
];

export class Tour {
  constructor(ui) { this.ui = ui; this.i = -1; this.el = null; this.spot = null; this.timer = null; }
  get on() { return this.i >= 0; }
  start() { this.ensure(); this.go(0); }
  ensure() {
    if (this.el) return;
    this.spot = document.createElement('div'); this.spot.id = 'tourSpot'; document.body.appendChild(this.spot);
    this.el = document.createElement('div'); this.el.id = 'tour'; this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-live', 'polite'); document.body.appendChild(this.el);
    this.el.addEventListener('click', e => { const b = e.target.closest('[data-tour]'); if (!b) return; const k = b.dataset.tour; if (k === 'next') this.go(this.i + 1); if (k === 'back') this.go(this.i - 1); if (k === 'end') this.end(); });
    window.addEventListener('resize', () => this.place());
  }
  go(i) {
    if (i < 0) i = 0; if (i >= TOUR.length) return this.end(); this.i = i; const s = TOUR[i];
    try { s.before?.(this.ui); } catch { }
    this.render(); clearInterval(this.timer);
    this.timer = setInterval(() => { this.place(); if (s.wait && s.wait(this.ui)) { clearInterval(this.timer); setTimeout(() => this.go(this.i + 1), 350); } }, 300);
  }
  render() {
    const s = TOUR[this.i]; const last = this.i === TOUR.length - 1;
    this.el.innerHTML = `<div class="tk">Guided tour · ${this.i + 1} of ${TOUR.length}</div><h3>${esc(s.title)}</h3><p>${s.text(this.ui)}</p>${s.wait ? `<p class="tw">${esc(s.waitText || '')}</p>` : ''}
      <div class="actions"><button data-tour="end">${last ? 'Close' : 'End tour'}</button>${this.i ? '<button data-tour="back">Back</button>' : ''}<button class="btn-blue" data-tour="next">${last ? 'Start playing' : s.wait ? 'Skip this step' : 'Next'}</button></div>`;
    this.place();
  }
  place() {
    if (!this.el) return; const s = TOUR[this.i]; if (!s) return; const t = s.target && $(s.target);
    const vis = t && !t.classList.contains('hidden') && t.offsetParent !== null;
    if (!vis) { this.spot.style.display = 'none'; this.el.style.left = '50%'; this.el.style.top = '50%'; this.el.style.transform = 'translate(-50%,-50%)'; return; }
    const r = t.getBoundingClientRect(); const pad = s.pad ?? 6;
    Object.assign(this.spot.style, { display: 'block', left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    // put the card beside the highlight, where there is room
    const W = innerWidth, H = innerHeight, cw = Math.min(360, W - 24), ch = this.el.offsetHeight || 200; let x, y;
    if (s.target === '#map') { x = W / 2 - cw / 2; y = H - ch - 70; }
    else if (r.left > cw + 40) { x = r.left - cw - 18; y = Math.min(H - ch - 12, Math.max(12, r.top)); }
    else if (W - r.right > cw + 40) { x = r.right + 18; y = Math.min(H - ch - 12, Math.max(12, r.top)); }
    else { x = Math.max(12, Math.min(W - cw - 12, r.left)); y = r.bottom + 14 + ch < H ? r.bottom + 14 : Math.max(12, r.top - ch - 14); }
    Object.assign(this.el.style, { left: `${x}px`, top: `${y}px`, transform: 'none', width: `${cw}px` });
  }
  end() { clearInterval(this.timer); this.i = -1; this.el?.remove(); this.spot?.remove(); this.el = this.spot = null; try { localStorage.setItem('im-tour', 'done'); } catch { } }
}
export const tourSeen = () => { try { return localStorage.getItem('im-tour') === 'done'; } catch { return true; } };
