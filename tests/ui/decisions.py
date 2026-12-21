"""Alliance consultations and history."""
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
          const {G,ui}=__im,{S,W}=G;
          const {officeTick}=await import('./js/presidency.js');
          const {addTreaty,declareWar,makePeace}=await import('./js/sim.js');
          S.treaties=[];addTreaty(G,o,W.cidx.CAN,'alliance');
          addTreaty(G,o,mex,'nap');
          declareWar(G,o,mex,'border crisis');
          S.t++;officeTick(G);
          ui.openTab('brief');
          window.endWar=()=>{S.t+=5;officeTick(G);makePeace(G,o,mex);ui.renderDrawer()};
        }""")
        page.locator('.exInbox button:visible',has_text='Alliance call').first.tap()
        page.tap('[data-response=answer]')
        assert 'Relations +2' in page.inner_text('.exRecord')
        page.locator('#executiveMeeting [data-response=close]').first.tap()
        js('endWar()')
        page.tap('[data-act=decision-history]')
        content=page.inner_text('#modalCard')
        for word in ['border crisis','Relations +2','oil','Peace signed']:
            assert word in content,content
        page.tap('#modalCard [data-m=close]')
        js("__im.ui.openTab('un')")
        assert 'Emergency session' in page.inner_text('#drawer')
        js("""async()=>{
          const {G,ui}=__im,{S}=G;
          const {intervState}=await import('./js/intervene.js');
          const {publicResponse}=await import('./js/decisions.js');
          S.nations[o]._lostToday=2;S.t+=24;publicResponse(G);
          intervState(G).occ[mex]={by:o,since:S.t,phase:'authority',recon:1,deaths:0,insurg:25,displaced:200};
          ui.openTab('brief');
        }""")
        assert 'peace pressure' in page.text_content('#drawer').lower(),page.text_content('#drawer')[:500]
        js("__im.ui.openTab('interv')")
        page.tap('[data-act=vtalks]')
        page.wait_for_function("__im.G.S.interv.occ[mex].talks>__im.G.S.t")
        js("__im.ui.renderDrawer()")
        assert 'Relief talks' in page.inner_text('#drawer')
        js("__im.ui.openTab(null)")
    assert not errors,errors
    print('Alliance and decision timeline passed desktop and touch')
