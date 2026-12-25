"""Procurement and operation records."""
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
    js("""async()=>{
      const {G,ui}=__im,{S}=G;
      const {noteDestroyed}=await import('./js/serviceRecords.js');
      const {setB}=await import('./js/state.js');
      const {declareWar,recruit}=await import('./js/sim.js');
      const {recordStrike}=await import('./js/strategic.js');
      declareWar(G,o,mex);setB(S,p,'industry',2);
      noteDestroyed(S,[{hp:0,t:'infantry'}]);recruit(G,o,p,'infantry');
      recordStrike(G,{a:o,to:dest,k:'cruise',n:3},2,'Depot disrupted');
      ui.openTab('logistics');
    }""")
    for width in [1400,390]:
        page.set_viewport_size(dict(width=width,height=840))
        text=page.text_content('#drawer')
        for word in ['1 replacement','h to delivery','Mission reports']:
            assert word in text,word
        page.locator('#drawer summary',has_text='Strike ·').first.tap()
        assert 'Depot disrupted' in page.inner_text('#drawer')
        assert '1 intercepted' in page.inner_text('#drawer')
        page.locator('#drawer summary',has_text='Strike ·').first.tap()
    assert not errors,errors
    print('Procurement, delivery and mission reports passed desktop and touch')
