// [Claude] Release 1 · one rule for every overlay in the rooms and the province view:
// Escape, a click outside or the close button closes only the topmost sheet, and
// whatever sat underneath (the same room, its computer, the wall map) stays put.
// Outside the rooms and the province view the map keeps its own Escape handling.
import { dismissAdvisor } from './audience.js';

const $ = id => document.getElementById(id);
const shown = id => { const el = $(id); return !!el && !el.classList.contains('hidden') && !el.hidden; };

export function installSheets(ui) {
  const res = () => ui.residence;
  // Where the player is coming back to when they leave a province opened from a room.
  ui.returnToRoom = () => {
    const back = ui.returnRoom; ui.returnRoom = null;
    if (!back) return false;
    res().show(back.room);
    if (back.station === 'wallmap') res().openWallMap?.(back.view);
    else if (back.station === 'intel') res().openIntel?.();
    else if (back.station) {
      res().computer(back.station);
      const input = res().el.querySelector('.agencyScreen input');
      if (input && back.query) { input.value = back.query; res().list(); }
    }
    return true;
  };

  // The topmost sheet, as a function that closes it, or null when nothing is open.
  function topmost() {
    if (shown('ctx')) return () => ui.closeCtx();
    if (shown('modal')) return () => ui.closeModal();
    if ($('audience')) return () => dismissAdvisor();
    const lc = ui.localCity;
    if (lc?.active) return lc.top();
    if (!res()?.active) return null;
    if (ui.tab) return () => ui.openTab(null);
    const r = res();
    if (r.wall) return () => r.closeWallMap();
    if (r.intel) return () => r.closeIntel();
    if (r.station) return () => r.closeComputer();
    return null;
  }
  ui.closeTopSheet = () => { const close = topmost(); if (close) close(); return !!close; };

  // Registered on window in the capture phase before any other overlay handler,
  // so exactly one sheet closes per key press.
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!res()?.active && !ui.localCity?.active) return;
    // Inside the wall map, with nothing on top of it, Escape first drops a pending
    // order and then the selection before it closes the display.
    const bare = !ui.tab && !shown('modal') && !shown('ctx') && !$('audience') && !ui.localCity?.active;
    if (bare && res()?.wall?.cancelOrder()) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const close = topmost();
    if (!close) return;
    e.preventDefault(); e.stopImmediatePropagation();
    close();
  }, true);

  // A press outside the topmost sheet closes it and goes no further, so it can't
  // fall through to the room's hotspots or to the world map underneath.
  let swallow = false;
  document.addEventListener('pointerdown', e => {
    if (!res()?.active || ui.localCity?.active) return;
    const t = e.target;
    if (t.closest('#modal,#ctx,#toast,#audience')) return;
    let close = null;
    if (ui.tab) { if (!t.closest('#drawer')) close = () => ui.openTab(null); }
    else if (res().intel) { if (!t.closest('.im-screen')) close = () => res().closeIntel(); }
    else if (res().station && !res().wall) { if (!t.closest('.agencyScreen')) close = () => res().closeComputer(); }
    if (!close) return;
    e.preventDefault(); e.stopPropagation();
    swallow = true; setTimeout(() => swallow = false, 600);
    close();
  }, true);
  document.addEventListener('click', e => { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
}
