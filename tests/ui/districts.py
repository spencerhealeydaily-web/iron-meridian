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
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    page.on('pageerror',lambda e:print(str(e),flush=True))
    js=page.evaluate
    js("""async () => {
      const {G,map,ui}=__im;
      G.S.paused=true; ui.close();
      window.tex=G.W.provinces.find(p=>p.n==='Texas').id;
      window.focusAt=(p,k,name)=>{
        const i=map.siteList(p).findIndex(s=>s.name===name);
        map.sel=p; map.cam.k=1; map.focusDistrict(p,i<0?undefined:i);
        map.cam.k=k; map.clampCam(); map.camMoved();
      };
      window.sim=await import('./js/sim.js');
    }""")
    def frame(name,script):
        js(script)
        page.wait_for_timeout(1400)
        page.screenshot(path=out/(name+'.png'))
        print(name,js('__im.map.siteHits.length'),flush=True)
    frame('usa-strategic','() => { const {map}=__im; map.cam.k=1; map.focus(tex,1.42); }')
    assert js('!__im.map.siteHits.length')
    frame('texas-region','() => { const {map}=__im; map.cam.k=1; map.focus(tex,5); map.sel=tex }')
    frame('texas-full','() => __im.map.focusDistrict(tex)')
    print(js("""() => {
      const {map}=__im, pts=map.districtPoints(tex);
      return map.siteList(tex).map((s,i)=>[s.name,...pts[i]])
    }"""),flush=True)
    assert js("""() => {
      const {map}=__im, pts=map.districtPoints(tex), sites=map.siteList(tex);
      return ['Dallas','Austin','Houston','Fort Worth','San Antonio'].every(name=>{
        const i=sites.findIndex(s=>s.name===name);
        return i>=0 && Math.hypot(pts[i][0]-sites[i].xy[0],pts[i][1]-sites[i].xy[1])<1;
      }) && new Set(pts.map(pt=>pt.join(','))).size===sites.length;
    }""")
    frame('texas-city',"() => focusAt(tex,48,'Dallas')")
    frame('texas-downtown',"() => focusAt(tex,100,'Dallas')")
    frame('texas-port',"() => focusAt(tex,25,'Houston')")
    frame('alps',"() => { const {G,map}=__im; map.cam.k=1; map.focus(G.W.provinces.find(p=>p.c==='CHE' && p.n==='Valais').id,32); }")
    frame('japan',"() => {const {G,map}=__im; map.cam.k=1; map.focus(G.S.nations[G.W.cidx.JPN].cap,32); }")
    frame('egypt',"() => {const {G,map}=__im; map.cam.k=1; map.focus(G.S.nations[G.W.cidx.EGY].cap,26); }")
    frame('alaska',"() => {const {G,map}=__im; map.cam.k=1; map.focus(G.W.provinces.find(p=>p.n==='Alaska').id,13); }")
    frame('texas-invasion',"""async () => {
      const {G,map}=__im, S=G.S;
      const {newArmy}=await import('./js/state.js');
      S.armies=S.armies.filter(a=>a.loc!==tex);
      const enemy=G.W.cidx.MEX; sim.declareWar(G,enemy,S.player,'test');
      const army=newArmy(S,enemy,tex,['infantry']);
      const i=map.siteList(tex).findIndex(s=>s.name==='Dallas');
      army.site=i; army.priority={p:tex,i};
      for(let n=0;n<16;n++) sim.tick(G);
      if(S.fronts[tex]?.sites[i].owner!==enemy || S.prov.o[tex]!==S.player) throw Error('partial occupation');
      map.setFlat(true); map.focusDistrict(tex); map.invalidate();
    }""")
    assert not errors,errors
    print('ERRORS',errors)
    browser.close()
    server.shutdown()
