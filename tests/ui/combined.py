"""Province inspection, construction orders, objective targeting and small screens."""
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
    page.on('console',lambda msg: errors.append(msg.text[:500]) if msg.type=='error' and
            ('Shader Error' in msg.text or 'GL_INVALID' in msg.text) else None)
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.set_default_timeout(90000)
    page.add_init_script("localStorage.setItem('im-mapview','flat')")
    fallback=os.getenv('NO_WEBGL')=='1'
    if fallback:
        page.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type==='webgl2'?null:original.call(this,type,...args);
          }""")
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector(".atlasTitle")
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    js=page.evaluate
    js("""async () => {
      const {G,map,ui}=__im,{S,W}=G;
      S.paused=true;
      window.p=W.provinces.find(q=>q.n==='Texas').id;
      const state=await import('./js/state.js');
      state.setB(S,p,'steelmill',1);
      map._siteTime=-1;
      window.idx=map.siteList(p).findIndex(s=>s.kind==='steelmill');
      ui.openTab(null);ui.openProvince(p);
    }""")
    page.set_default_timeout(15000)
    js("""async()=>{
      const {G,ui}=__im,{S,W}=G,o=S.player,n=S.nations[o];
      const {setB,newArmy}=await import('./js/state.js');
      const {declareWar}=await import('./js/sim.js');
      const {stock}=await import('./js/missiles.js');
      S.armies=[];n.techs.push('slbm','cm1','icbm');stock(n).cruise=4;
      n.money=n.steel=2000;
      setB(S,p,'airbase',0);
      const sea=W.edges[p].find(e=>e.to>=W.P).to;
      window.ship=newArmy(S,o,sea,['navy','sub','carrier']);
      declareWar(G,o,W.cidx.MEX,'test');
      window.dest=S.prov.o.map((owner,i)=>owner===W.cidx.MEX?i:-1).filter(i=>i>=0).sort((a,b)=>W.dist(sea,a)-W.dist(sea,b))[0];
      ui.openProvince(p);
    }""")
    page.click('#side .baseRequests summary')
    page.click('#side [data-act=base-request][data-k=airbase]')
    assert js('__im.G.S.prov.q[p].some(j=>j.id==="airbase")')
    js('__im.ui.openProvince(dest)')
    page.click('#side [data-fleet][data-n="3"]')
    assert js('__im.G.S.cmsl[0].from===ship.loc')
    js('__im.ui.openTab("military")')
    assert 'Air reconnaissance' in page.text_content('#drawer')
    assert '3/6 cells' in page.text_content('#drawer')
    page.click('#drawer [data-act=inspect-fleet]')
    assert js('__im.ui.view.a.id===ship.id')
    page.click('#side [data-act=deck]')
    assert js('ship.screen')
    js("""async()=>{
      const {G,ui}=__im,{S}=G;
      const {setB,newArmy}=await import('./js/state.js');
      setB(S,p,'airbase',1);
      window.wing=newArmy(S,S.player,p,['fighter']);
      ui.openArmy(wing);
    }""")
    page.click('#side [data-act=mission][data-k=recon]')
    js('__im.ui.onMapClick({prov:ship.loc},{})')
    assert js('wing.mis.k==="recon" && !__im.G.S.recon?.length')
    js("""async()=>{
      const {G,ui}=__im;
      const {airMissions}=await import('./js/airwar.js');
      G.S.t=wing.mis.due;airMissions(G);
      ui.openTab("military");
    }""")
    assert 'Submerged contacts unconfirmed' in page.text_content('#drawer')
    js('__im.ui.openTab("nuclear")')
    assert not errors,errors
    print('Base order, fleet selection, sea salvo and Military dashboard OK')
