"""Standalone desktop, touch and occupation regression checks."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
out = Path(__file__).parent / 'out'
out.mkdir(exist_ok=True)
handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parents[2] / 'game')
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    page = browser.new_page(viewport=dict(width=1400,height=850),has_touch=True)
    errors = []
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    js("""async () => {
      const {G,ui,map}=__im, {W,S}=G;
      S.paused=true;
      window.sim=await import('./js/sim.js');
      const {newArmy,setB}=await import('./js/state.js');
      window.p=W.provinces.find(q=>q.n==='Texas').id;
      S.armies=S.armies.filter(a=>a.loc!==p);
      setB(S,p,'hospital',1);setB(S,p,'renew',1);
      map._siteTime=-1;
      window.a=newArmy(S,S.player,p,['infantry']);
      a.u[0].hp=sim.maxHP(S.nations[a.o],'infantry')*.82;a.sup=1;
      window.idx=map.siteList(p).findIndex(s=>s.kind==='hospital');
      ui.openArmy(a);map.focusDistrict(p,idx);
    }""")
    page.locator('#side [data-act=recover]').click()
    assert js('a.priority.recover && a.priority.i===idx')
    js("""async () => {
      const {ui,G,map}=__im, {tickFronts}=await import('./js/territory.js');
      for(let n=0;n<20 && a.site!==idx;n++)tickFronts(G,sim.armyDomain,sim.transfer);
      ui.renderSide();map.focusDistrict(p,idx);
    }""")
    assert js('sim.recovery(__im.G,a).admitted')
    assert 'Hospital care' in page.inner_text('#side')
    page.screenshot(path=out/'recovery.png')
    js('() => {const {map,ui}=__im;ui.close();map.sel=p;map.focusDistrict(p,idx)}')
    page.wait_for_function('__im.map.siteHits.some(h=>h.p===p && h.i===idx && Math.abs(h.x-__im.map.vw/2)<4)')
    x,y=js("""() => {
      const {map}=__im,h=map.siteHits.find(s=>s.p===p && s.i===idx),r=map.cv.getBoundingClientRect();
      return [r.left+h.x,r.top+h.y-h.size*.25]
    }""")
    page.mouse.click(x,y)
    assert 'local power' in page.inner_text('#modalCard .service-card')
    assert js("document.querySelector('.district-order img').src.includes('america_clinic')")
    page.screenshot(path=out/'hospital.png')
    js('() => sim.recoverArmies(__im.G)')
    assert js('!a.priority')
    assert not errors,errors
    print('Hospital orders and automatic release OK')
    browser.close()
    server.shutdown()
