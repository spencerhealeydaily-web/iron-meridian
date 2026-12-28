"""Integrated city campaign: anchor identity, private routes and view-independent simulation."""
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
    # Select the actual textured flat-map rendering path, not satellite or globe mode.
    page.add_init_script("localStorage.setItem('im-mapview','flat');localStorage.setItem('im-relief','0')")
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector(".atlasTitle")
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    js("""async()=>{
      const {G,map,ui}=__im,{W,S}=G;
      const {newArmy}=await import('./js/state.js');
      const {declareWar}=await import('./js/sim.js');
      S.paused=true;window.p=W.provinces.find(q=>q.n==='Texas').id;
      window.o=S.player;window.mex=W.cidx.MEX;
      const n=W.edges[p].find(e=>e.to<W.P&&S.prov.o[e.to]===o).to;
      const end=W.edges[n].find(e=>e.to<W.P&&e.to!==p&&S.prov.o[e.to]===o).to;
      S.armies=[];declareWar(G,o,mex);
      window.own=newArmy(S,o,p,['infantry','armor']);
      window.enemy=newArmy(S,mex,p,['infantry','armor']);
      const {unitImgSrc}=await import('./js/art.js');window.armorArt=unitImgSrc('armor');window.artSource=unitImgSrc;
      own.path=[n,end];enemy.path=[n,end];window.end=end;
      window.originalOrders=JSON.stringify(S.armies.map(a=>[a.id,a.loc,a.path,a.site,a.march]));
      window.calls=[];
      const original=map.routePoint;
      map.routePoint=function(a,p,...rest){if(a)calls.push([a.id,p]);return original.call(this,a,p,...rest)};
      ui.close();map.sel=p;
    }""")
    assert js('''()=>{const {map,G}=__im;const a=map.anchors;
       return a.length===G.W.P&&a.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.y))&&
       new Set(a.map(x=>x.x+","+x.y)).size===a.length;}''')
    for mode in ("wall", "flat", "globe"):
        js("""mode=>{const {map}=__im;
          map.wall=false;map.setFlat(mode!=='globe');
          map.wall=mode==='wall';map.fitWorld();map.focus(p,mode==='wall'?2:4);
          calls.length=0;map.invalidate();map.draw(performance.now());
        }""",mode)
        page.wait_for_timeout(450)
        assert js('!calls.some(([id,target])=>id===enemy.id&&target===end)')
        if mode!='wall': assert js('calls.some(([id,target])=>id===own.id&&target===end)')
        else: assert js('__im.map.armyRects.some(r=>r.a.id===own.id && [0,5].includes(r.w-r.h))')
        assert js('armorArt && artSource("armor")===armorArt')
        assert js('originalOrders===JSON.stringify(__im.G.S.armies.map(a=>[a.id,a.loc,a.path,a.site,a.march]))')
        assert js('__im.map.siteHits.length===0')
        page.screenshot(path=out/f'integration-{mode}.png')
    js("""()=>{const {map}=__im;map.wall=false;map.setFlat(true);map.focus(p,320);map.invalidate()}""")
    page.wait_for_timeout(400)
    page.screenshot(path=out/'integration-texas-zoom.png')
    # Capture a real campaign state with a contested city and compare
    # the exact same automatic orders with/without an open local view.
    js("""async()=>{
      const {G,ui,map}=__im,{S,W}=G;
      const {newFront}=await import('./js/territory.js');
      const {packState,unpackState}=await import('./js/state.js');
      const {makeG,tick}=await import('./js/sim.js');
      own.path=[];enemy.path=[];own.site=enemy.site=1;
      S.fronts[p]=newFront(G,p);S.prov.occBy[p]=mex;
      const packed=await packState(S);
      window.opened=makeG(W,await unpackState(packed));
      window.clone=makeG(W,await unpackState(packed));window.advance=tick;
      // Both copies undergo the same load-time cache initialization. Only one
      // gets the real local-city interface, isolating rendering from reload.
      if(opened.S.seed!==clone.S.seed)throw Error('initial random state differs');
      ui.G=opened;map.G=opened;__im.G=opened;map._siteTime=-1;
      window.result=game=>{const state=game.S;const front=state.fronts[p];return JSON.stringify({
        t:state.t,owner:state.prov.o[p],occ:state.prov.occ[p],
        timer:front?.timer,sites:front?.sites.map(s=>[s.kind,s.owner,s.by,s.progress,s.contested]),
        troops:state.armies.filter(a=>a.id===own.id||a.id===enemy.id).map(a=>[a.id,a.site,a.march,a.u.map(u=>[u.t,u.hp])])
      })};
      ui.openLocalCity(p);
    }""")
    page.wait_for_selector('.borough')
    js('for(let i=0;i<4;i++){advance(__im.G);advance(clone)}')
    assert js('result(__im.G)===result(clone)'),js('[result(__im.G),result(clone)]')
    page.set_viewport_size(dict(width=390,height=844))
    page.wait_for_timeout(500)
    page.screenshot(path=out/'integration-city-touch.png')
    assert not errors,errors
    print('Strategic anchors, private routes, unchanged orders in three modes, and visible/offscreen automatic parity passed')
    browser.close()
