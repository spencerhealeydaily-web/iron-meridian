"""Border forecasts and local orders."""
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
    page.set_default_timeout(18000)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    js("""async () => {
      const {G,map,ui}=__im, {S,W}=G;
      S.paused=true;
      window.o=S.player; window.mex=W.cidx.MEX;
      window.p=W.provinces.find(q=>q.n==='Texas').id;
      window.dest=W.edges[p].find(e=>S.prov.o[e.to]===mex).to;
      const {newArmy}=await import('./js/state.js');
      window.a=newArmy(S,o,p,['infantry']);
      ui.openArmy(a);map.setFlat(true);map.cam.k=1;map.focus(dest,3);
    }""")
    js("__im.ui.onMapClick({prov:dest},{})")
    assert set(page.locator(".fieldChoices [data-m^=intent-]").evaluate_all("els=>els.map(e=>e.dataset.m)"))=={"intent-attack","intent-blitz","intent-encircle","intent-raid","intent-siege","intent-defend","intent-reinforce","intent-occupy","intent-withdraw"}
    assert page.is_disabled("[data-m=intent-defend]")
    assert "Lowest supply" in page.inner_text("#modalCard")
    page.click(".orderBrief summary")
    page.click("[data-m=intent-attack]")
    assert not js("__im.G.atWar(o,mex) || a.path.length")
    page.click("[data-m=advance]")
    assert "Declare war on Mexico?" in page.text_content("#modalCard")
    page.click("#modal [data-m=no]")
    assert not js("__im.G.atWar(o,mex) || a.path.length")
    page.click(':is(#side,#unitbar) [data-act=move]:visible')
    js('__im.map.setPreview([a],dest,false)')
    assert js('__im.map.preview.wars.includes(mex) && __im.map.preview.items[0].path.includes(dest)')
    page.wait_for_timeout(700)
    page.screenshot(path=out/'forecast.png')
    js('__im.ui.onMapClick({prov:dest},{})')
    assert 'Declare war on Mexico?' in page.text_content('#modalCard')
    assert not js('__im.G.atWar(o,mex) || a.path.length')
    page.screenshot(path=out/'border-confirm.png')
    page.click('#modal [data-m=no]')
    assert not js('__im.G.atWar(o,mex) || a.path.length')
    page.click(':is(#side,#unitbar) [data-act=attack]:visible')
    js('__im.ui.onMapClick({prov:dest},{})')
    page.click('#modal [data-m=ok]')
    assert js('__im.G.atWar(o,mex) && a.path.includes(dest)')
    js("""() => {
      const {map,ui}=__im;
      ui.openArmy(a); map.focusDistrict(p,1);
      ui.command([a],{prov:p,site:1});
      if(a.march?.to!==1) throw Error('local order delayed');
      a.march.progress=.3;
      ui.command([a],{prov:p,site:1});
      if(a.march.progress!==.3) throw Error('progress lost');
    }""")
    js("() => {__im.ui.openArmy(a);__im.ui.renderSide()}")
    page.click(":is(#side,#unitbar) [data-act=resume-auto]:visible")
    assert js("!a.priority && !a.march")
    assert not errors, errors
    print('Border forecast, consent, attack and local march continuity OK')
    browser.close()
    server.shutdown()
