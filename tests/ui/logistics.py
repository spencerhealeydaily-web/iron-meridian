"""Transport and staffing display."""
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
    page.add_init_script("localStorage.setItem('im-mapview','flat')")
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector(".atlasTitle")
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    js=page.evaluate
    js('__im.G.S.paused=true;__im.ui.openTab(null)')
    page.set_default_timeout(15000)
    js("""async()=>{
      const {G,ui,map}=__im;
      const {available,fields}=await import('./js/airbridge.js');
      const a=G.S.armies.find(a=>available(G,a));
      window.airID=a.id;
      window.dest=fields(G,G.S.player).find(p=>G.S.prov.o[p]===G.W.cidx.GBR);
      map.focus(a.loc,3); ui.openArmy(a);
    }""")
    page.tap('#unitbar [data-act=fly]')
    page.select_option('#liftTo',str(js('dest')))
    assert 'service after arrival' in page.inner_text('#liftQuote')
    page.tap('#modalCard [data-m=fly]')
    js("""async()=>{
        const {G,ui}=__im,{S}=G;
        const {landFlights}=await import('./js/airbridge.js');
        const {servicePosts}=await import('./js/sim.js');
        S.t=S.airlifts[0].t1;landFlights(G,()=>{});servicePosts(G);
        ui.openTab('military');
    }""")
    for width in [1400,390]:
        page.set_viewport_size(dict(width=width,height=820))
        text=page.text_content('#drawer')
        for word in ['support staff','in maintenance','Resupplied']:
            assert word in text,word
    assert not errors,errors
    print('Transport quote, maintenance and garrison status on both screens passed')
