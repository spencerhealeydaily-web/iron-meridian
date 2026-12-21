"""Military intelligence comparison and expiry."""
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
          const {recordReport,observe}=await import('./js/recon.js');
          S.recon=[];S.t=48;
          const snap=observe(G,p,o,'Air wing #4',false);
          recordReport(S,{...snap,count:snap.count+1,summary:'1 infantry'});
          ui.openTab('military');
        }""")
        page.tap('#drawer [data-act=verify-report]')
        assert js('!!__im.G.S.recon[0].check')
        js("""async()=>{
          const {G,ui}=__im,{S}=G;
          const {resolveChecks}=await import('./js/corroboration.js');
          S.t=S.recon[0].check.due;resolveChecks(G);ui.renderDrawer();
        }""")
        text=page.inner_text('.reconFile')
        assert 'Reports differ' in text and 'Air wing #4' in text and 'confidence' in text,text
        assert page.locator('.evidence p').count()==2
        assert 'I was wrong' in text,text
        js("""async()=>{
          const {G,ui}=__im,{S}=G;
          const {recordReport,observe}=await import('./js/recon.js');
          const {level}=await import('./js/spy.js');
          level(G,o,mex);S.spy.net[o+':'+mex]=35;S.sources={};S.recon=[];
          recordReport(S,observe(G,dest,o,'Air wing #4',false));
          ui.renderDrawer();
        }""")
        page.tap('#drawer [data-source="Agent network"]')
        js("""async()=>{
          const {G,ui}=__im,{S}=G;
          const {resolveChecks}=await import('./js/corroboration.js');
          const rand=G.rnd;G.rnd=()=>0;
          S.t=S.recon[0].check.due;resolveChecks(G);G.rnd=rand;ui.renderDrawer();
        }""")
        page.tap('[data-act=investigate-source]')
        assert 'Source review' in page.inner_text('.reconFile')
        js("""async()=>{
          const {G,ui}=__im;
          const {resolveChecks}=await import('./js/corroboration.js');
          G.S.t+=6;resolveChecks(G);ui.renderDrawer();
        }""")
        assert 'Double agent confirmed' in page.inner_text('.reconFile')
        js("__im.ui.openTab(null)")
    assert not errors,errors
    print('Desktop and phone request and comparison passed')
