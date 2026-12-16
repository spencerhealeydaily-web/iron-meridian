"""Geographic terrain, local upgrades and national construction."""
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
    page.set_default_timeout(90000)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    page.wait_for_function('!!__im.map.earth',timeout=90000)
    js("""async () => {
      const {G,map,ui}=__im,{S,W}=G;
      S.paused=true;
      window.p=W.provinces.find(q=>q.n==='Texas').id;
      map.setFlat(true);map.cam.k=.5;map.focus(p,.8);map.invalidate();
      const original=S.prov.o[p], color=map.fillColor(p);
      S.prov.o[p]=W.cidx.MEX;
      if(color!==map.fillColor(p)) throw Error('ownership tint in geographic mode');
      S.prov.o[p]=original;
    }""")
    page.wait_for_timeout(2400)
    page.screenshot(path=out/'natural.png')
    js('__im.map.focus(p,3);__im.map.invalidate()')
    page.wait_for_timeout(1500)
    page.screenshot(path=out/'regional.png')
    js("""async () => {
      const {G,map,ui}=__im, {S}=G;
      window.state=await import('./js/state.js');
      window.territory=await import('./js/territory.js');
      S.armies=S.armies.filter(a=>a.loc!==p);
      state.setB(S,p,'steelmill',1);
      state.setB(S,p,'munitions',1);
      map._siteTime=-1;
      window.idx=map.siteList(p).findIndex(s=>s.kind==='steelmill');
      ui.close();map.sel=p;map.focusDistrict(p,idx);
    }""")
    page.wait_for_function('__im.map.siteHits.some(h=>h.p===p && h.i===idx && Math.abs(h.x-__im.map.vw/2)<4)')
    page.wait_for_timeout(900)
    page.screenshot(path=out/'mill-map.png')
    x,y=js("""() => {
      const {map}=__im,h=map.siteHits.find(s=>s.p===p && s.i===idx),r=map.cv.getBoundingClientRect();
      return [r.left+h.x,r.top+h.y-h.size*.25]
    }""")
    page.mouse.click(x,y)
    assert 'Steel mill' in page.inner_text('.site-management')
    page.screenshot(path=out/'mill-upgrade.png')
    page.click('[data-m=site-build]')
    assert js('__im.G.S.prov.q[p].some(q=>q.id==="steelmill")')
    page.click('[data-m=site-cancel]')
    assert js('!__im.G.S.prov.q[p].length')
    page.click('[data-m=site-build]')
    page.click('[data-m=site-rush]')
    assert js("state.getB(__im.G.S,p,'steelmill')===2 && __im.map.siteList(p)[idx].tier===2")
    page.click('[data-m=plan]')
    page.select_option('#plan-key','munitions')
    page.check('#plan-new')
    page.select_option('#plan-limit','10')
    page.screenshot(path=out/'national-build.png')
    page.click('[data-m=fund]')
    assert js("__im.G.S.prov.q.filter(q=>q.some(j=>j.id==='munitions')).length>1")
    page.click('[data-m=no]')
    page.set_viewport_size(dict(width=390,height=844))
    js("__im.ui.openProvince(p)")
    page.locator('[data-act=manage-site][data-i="'+str(js('idx'))+'"]').tap()
    assert js("document.querySelector('#modalCard').scrollWidth<=document.querySelector('#modalCard').clientWidth+1")
    page.screenshot(path=out/'mill-mobile.png')
    js("""() => {
      const {G,ui}=__im;
      G.S.fronts[p]=territory.newFront(G,p);
      G.S.fronts[p].sites[idx].owner=G.W.cidx.MEX;
      ui.siteOrders(p,idx);
    }""")
    assert not page.locator('[data-m=site-build]').count()
    assert 'Counterattack' in page.inner_text('#modalCard')
    assert not errors,errors
    print('Geographic map, on-site management, national plan, mobile and occupied sites OK')
    browser.close()
    server.shutdown()
