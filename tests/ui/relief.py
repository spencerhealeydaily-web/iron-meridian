"""City relief and funded reconstruction."""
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
    for width in [1400,390]:
        page.set_viewport_size(dict(width=width,height=840))
        js("""async()=>{
          const {G,ui}=__im,{S}=G;
          const {sites}=await import('./js/territory.js');
          const {recoveryTick}=await import('./js/recovery.js');
          S.t=10; S.damage={};
          const f=S.fronts[p]={cityRules:1,owner:o,sites:sites(G,p),held:0,timer:0};
          f.sites[0].contested=true;
          for(let i=0;i<10;i++){S.t++;recoveryTick(G)}
          ui.openLocalCity(p);
        }""")
        page.wait_for_selector('.nightOps.blackout .survey')
        page.wait_for_selector('[data-burning]')
        page.tap('.reliefTab')
        page.wait_for_selector('.reliefSheet')
        assert 'waiting' in page.inner_text('.reliefSheet')
        assert not page.is_visible('.reliefSheet button:last-child')
        js('delete __im.G.S.fronts[p]')
        page.tap('.reliefSheet button:last-child')
        page.wait_for_function('__im.G.S.damage[p].contract===o')
        page.tap('.reliefSheet button:first-child')
        page.tap('.borough [data-action=back]')
    assert not errors,errors
    print('Live damage, night, blackout and funded reconstruction passed on desktop and touch')
