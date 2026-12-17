"""[Claude] Release 1 player paths (ROADMAP_COMMAND.md): sheets close one at a time and
return to the same room, the Situation Room wall map and intelligence monitors, open
building lots and objective attacks, persistent own routes, patrols and drone strikes,
on desktop and on a touch phone, and a save round trip of everything they create."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

out = Path(__file__).parent / 'out'
out.mkdir(exist_ok=True)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


handler = partial(Quiet, directory=Path(__file__).resolve().parents[2] / 'game')
errors = []


def start(pw, port, **view):
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    page = browser.new_page(**view)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.set_default_timeout(60000)
    page.goto(f'http://127.0.0.1:{port}/')
    page.click('[data-act=deskStart]')
    page.wait_for_selector('#residence:not([hidden])')
    page.evaluate('__im.G.S.paused=true')
    return browser, page


def state(page):
    return page.evaluate('''({res:!__im.ui.residence.el.hidden, room:__im.ui.residence.room,
      station:__im.ui.residence.station, tab:__im.ui.tab, lc:!!__im.ui.localCity,
      modal:!document.getElementById('modal').classList.contains('hidden')})''')


WAR = '''(async()=>{const {declareWar}=await import('./js/sim.js');const {newArmy}=await import('./js/state.js');
  const G=__im.G,S=G.S,P=S.player,W=G.W,M=W.codes.indexOf('MEX');declareWar(G,P,M,'test');__im.map.ownersChanged();
  const tx=W.provinces.findIndex(q=>q.n==='Texas');
  return [newArmy(S,P,tx,['infantry','loiter','loiter','swarm']).id,newArmy(S,P,tx,['fighter','fighter']).id,newArmy(S,P,tx,['drone']).id]})()'''

with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_port

    # ---------------- desktop ----------------
    browser, page = start(pw, port, viewport=dict(width=1400, height=850))
    js = page.evaluate
    def hit(k): page.locator(f'[data-office="{k}"]:visible').first.click()

    # 1 · sheets: an outside click closes only the drawer and never falls through to the map
    hit('laws')
    page.mouse.click(30, 420)
    s = state(page); assert s['res'] and s['room'] == 'civil' and not s['tab'], s
    hit('terminal'); page.fill('.agencyScreen input', 'research'); page.press('.agencyScreen input', 'Enter')
    page.wait_for_selector('.rtabs')
    page.keyboard.press('Escape')
    s = state(page); assert not s['tab'] and s['station'] == 'terminal', s  # the computer stays open
    page.keyboard.press('Escape')
    s = state(page); assert s['res'] and not s['station'], s
    # province entered from the operations table comes back to it
    hit('militaryRoom'); hit('operations'); page.fill('.agencyScreen input', 'Texas'); page.click('[data-sector]')
    page.wait_for_selector('#localcity')
    assert 'Situation room' in page.inner_text('#localcity [data-cmd=back]')
    page.click('#localcity .lc-sites [data-site="0"]'); page.wait_for_selector('#modal:not(.hidden)')
    page.keyboard.press('Escape')
    s = state(page); assert s['lc'] and not s['modal'], s  # Escape closed the dialog, not the province
    page.keyboard.press('Escape')
    page.wait_for_selector('#residence:not([hidden]) .agencyScreen')
    assert js("document.querySelector('.agencyScreen input').value") == 'Texas'
    page.keyboard.press('Escape')

    # 4 · lots in a friendly province: build one through the lot card
    page.click('[data-office=operations]'); page.fill('.agencyScreen input', 'Texas'); page.click('[data-sector]')
    page.wait_for_selector('#localcity .lc-sites .lot')
    kind = js("document.querySelector('#localcity .lc-sites .lot').dataset.lot")
    page.click(f'#localcity [data-lot={kind}]')
    page.click(f'#localcity aside [data-act=build][data-k={kind}]')
    tx = js("__im.G.W.provinces.findIndex(q=>q.n==='Texas')")
    assert js(f"__im.G.S.prov.q[{tx}].some(j=>j.k==='b'&&j.id==='{kind}')"), 'lot construction queued'
    page.screenshot(path=out / 'r1-lot.png')
    page.click('#localcity [data-cmd=back]')
    page.wait_for_selector('#residence:not([hidden])')
    page.keyboard.press('Escape')

    ids = js(WAR)
    # 4 · hostile province: objectives offer an attack
    page.click('[data-office=operations]'); page.fill('.agencyScreen input', 'Chihuahua'); page.click('[data-sector]')
    page.wait_for_selector('#localcity')
    assert 'Army orders' in page.inner_text('#localcity [data-cmd=build]')
    assert not js("document.querySelector('#localcity .lc-sites .lot')"), 'no lots in enemy provinces'
    page.click('#localcity .lc-sites [data-site="0"]')
    assert 'Attack' in page.inner_text('#modalCard [data-m=site]')
    page.screenshot(path=out / 'r1-objective.png')
    page.keyboard.press('Escape'); page.keyboard.press('Escape')
    page.wait_for_selector('#residence:not([hidden])')
    page.keyboard.press('Escape')

    # 3 · intelligence monitors with live data
    hit('incidents'); page.wait_for_selector('.intelmon [data-watch]')
    assert 'MEX' in page.inner_text('.intelmon [data-im=net]')
    assert js("document.querySelectorAll('.intelmon .im-contact').length") > 0
    page.click('[data-im=file]'); s = state(page); assert s['tab'] == 'incidents' and s['station'] == 'intel', s
    page.keyboard.press('Escape'); assert js("!!document.querySelector('.intelmon')")
    page.screenshot(path=out / 'r1-intel.png')
    page.click('.intelmon .im-contact')  # a contact opens the wall map on it
    page.wait_for_selector('.wallmap canvas')

    # 2 + 6 · wall map: drone strike and patrol, then move, then return
    page.wait_for_timeout(500)
    js(f"(()=>{{const w=__im.ui.residence.wall,a=__im.G.S.armies.find(x=>x.id=={ids[0]});w.sel=new Set([a]);w.center(a);w.k=1.4;w.clampCam();w.panel();}})()")
    page.click('.wallmap [data-wall=drones]')
    page.wait_for_timeout(100)
    xy = js(f'''(async()=>{{const {{droneTargets}}=await import('./js/airwar.js');const {{seen}}=await import('./js/spy.js');
      const w=__im.ui.residence.wall,G=__im.G,a=G.S.armies.find(x=>x.id=={ids[0]});
      const t=droneTargets(G,a,x=>seen(G,G.S.player,x))[0].army;const r=w.rects.find(r=>r.a===t);return [r.x,r.y,t.id]}})()''')
    page.mouse.click(xy[0], xy[1])
    assert js(f"__im.G.S.armies.some(a=>a.mis&&a.mis.target==={xy[2]})"), 'drone flight launched'
    js(f"(()=>{{const w=__im.ui.residence.wall,a=__im.G.S.armies.find(x=>x.id=={ids[1]});w.sel=new Set([a]);w.panel();}})()")
    page.click('.wallmap [data-wall=patrol]')
    ok = js("(()=>{const w=__im.ui.residence.wall,G=__im.G,q=G.W.provinces.find(q=>q.n==='Oklahoma');return w.toScreen(q.x,q.y)})()")
    page.mouse.click(ok[0], ok[1])
    assert js(f"__im.G.S.armies.find(x=>x.id=={ids[1]}).mis?.k==='patrol'")
    js(f"(()=>{{const w=__im.ui.residence.wall,a=__im.G.S.armies.find(x=>x.id=={ids[2]});w.sel=new Set([a]);w.panel();}})()")
    assert not js("!!document.querySelector('.wallmap [data-wall=patrol]')"), 'drones are not offered patrol'
    page.click('.wallmap [data-wall=clear]')
    page.click('.wallmap [data-army]')
    dest = js('''(()=>{const w=__im.ui.residence.wall,a=w.selected()[0],G=__im.G;const e=G.W.edges[a.loc].find(e=>e.to<G.W.P&&G.S.prov.o[e.to]===G.S.player);
      const q=G.W.provinces[e.to];return [e.to,...w.toScreen(q.x,q.y)]})()''')
    page.mouse.move(dest[1], dest[2]); page.mouse.move(dest[1] + 1, dest[2])
    assert 'ETA' in page.inner_text('.wallmap aside') or 'Local' in page.inner_text('.wallmap aside')
    page.mouse.click(dest[1], dest[2])
    assert js(f"__im.ui.residence.wall.selected()[0].path.at(-1)") == dest[0]
    page.screenshot(path=out / 'r1-wallmap.png')
    page.keyboard.press('Escape'); page.keyboard.press('Escape')
    s = state(page); assert s['res'] and s['room'] == 'military' and not s['station'], s

    # 5 · the committed route stays drawn on the world map after the selection clears
    hit('world')
    page.click('.wallmap [data-wall=full]')
    page.wait_for_selector('#atlasNav')
    js('__im.ui.close()')
    assert js("__im.G.S.armies.some(a=>a.o===__im.G.S.player&&a.path.length)")
    page.screenshot(path=out / 'r1-routes.png')

    # saves: lots under construction, drone targets and patrols survive a round trip, and the clock runs on
    assert js(f'''async () => {{
      const {{packState,unpackState,migrateState}}=await import('./js/state.js');const {{tick}}=await import('./js/sim.js');
      const G=__im.G;const S=await unpackState(await packState(G.S));if(!migrateState(S).ok) return false;
      const flight=S.armies.find(a=>a.mis?.target!=null), wing=S.armies.find(a=>a.id=={ids[1]});
      if(!flight||wing.mis?.k!=='patrol'||!S.prov.q[{tx}].some(j=>j.id==='{kind}')) return false;
      const t=G.S.t;G.S.paused=false;for(let i=0;i<24;i++) tick(G);G.S.paused=true;return G.S.t===t+24;
    }}''')
    browser.close()

    # ---------------- touch phone ----------------
    browser, page = start(pw, port, viewport=dict(width=390, height=844), has_touch=True, is_mobile=True)
    js = page.evaluate
    js(WAR)
    page.locator('[data-office="militaryRoom"]:visible').first.tap()
    page.locator('[data-office="world"]').first.tap()
    page.wait_for_selector('.wallmap canvas'); page.wait_for_timeout(500)
    page.locator('.wallmap [data-army]').first.tap()
    assert js('__im.ui.residence.wall.selected().length') == 1
    dest = js('''(()=>{const w=__im.ui.residence.wall,a=w.selected()[0],G=__im.G;const e=G.W.edges[a.loc].find(e=>e.to<G.W.P&&G.S.prov.o[e.to]===G.S.player);
      const q=G.W.provinces[e.to];return [e.to,...w.toScreen(q.x,q.y)]})()''')
    page.tap('.wallmap [data-wall=move]')
    page.touchscreen.tap(dest[1], dest[2])
    assert js('__im.ui.residence.wall.selected()[0].path.at(-1)') == dest[0], 'tap to move'
    page.screenshot(path=out / 'r1-phone-wall.png')
    page.tap('.wallmap [data-wall=back]')
    page.locator('[data-office="incidents"]').first.tap()
    page.wait_for_selector('.intelmon')
    page.screenshot(path=out / 'r1-phone-intel.png')
    page.tap('[data-im=back]')
    browser.close()

    errors = [e for e in errors if 'fonts.g' not in e]
    assert not errors, errors
    print('Release 1: sheets, return path, wall map, intelligence, lots, objectives, routes, patrol, drones, touch and saves OK')
