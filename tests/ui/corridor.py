"""One campaign convoy, zoom and district inspection."""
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
    page = browser.new_page(viewport=dict(width=1400,height=850),has_touch=False,ignore_https_errors=True)
    errors = []
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.set_default_timeout(90000)
    page.add_init_script("localStorage.setItem('im-mapview','flat')")
    page.goto(os.getenv("SITE") or f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    js("""async()=>{
      const {G,map,ui}=__im,{S,W}=G;
      S.paused=true;ui.close();ui.openTab(null);
      window.texas=W.provinces.find(q=>q.n==='Texas').id;
      const {newArmy}=await import('./js/state.js');
      const {declareWar,moveArmy}=await import('./js/sim.js');
      declareWar(G,S.player,W.cidx.MEX);
      window.convoy=newArmy(S,S.player,texas,['armor','armor','armor']);
      if(!moveArmy(G,convoy,996,{noSea:true}).ok)throw Error('route');
      window.cross=W.edges[texas].find(e=>e.to===996);
      window.view=(x,y,k)=>{map.cam.k=k;map.cam.x=map.vw/2-x*k;map.cam.y=map.vh/2-y*k;map.clampCam();map.invalidate()};
      for(const [n,x,y,pop,cap,p] of map.displayTowns.filter(t=>['Laredo','Nuevo Laredo'].includes(t[0]))){
        if(!map.ctx.isPointInPath(new Path2D(map.paths[p].path),...map.toScreen(x,y),'evenodd')){
          const c=document.createElement('canvas').getContext('2d');
          if(!c.isPointInPath(map.paths[p].path,x,y,'evenodd'))throw Error(n+' on wrong bank');
        }
      }
    }""")
    for name,x,y,k in [('wide',950,662,5),('coast',946,678,23),('bridge',934,685,123),('city',948.5,634,150)]:
        js(f'convoy.prog=cross.km*.56;view({x},{y},{k})')
        page.wait_for_timeout(520)
        page.screenshot(path=out/f'pilot-{name}.jpg')
    js("""()=>{const {map}=__im;map.selArmy=convoy;map.sel=texas;
      window.state=()=>JSON.stringify([map.selArmy.id,map.sel,convoy.loc,convoy.path,convoy.prog,__im.G.S.t]);
      window.before=state(); view(934.075,685.55,6)}""")
    x,y=js("()=>{const r=__im.map.cv.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}")
    page.mouse.move(x,y)
    record=os.getenv('RECORD')
    if record:
        (out/'frames').mkdir(exist_ok=True)
    n=30 if record else 6
    for i in range(2*n):
        page.mouse.wheel(0,(-1 if i<n else 1)*2300/n)
        page.wait_for_timeout(130)
        if record: page.screenshot(path=out/f'frames/{i:03}.jpg',quality=86)
        if i==n-1: assert js('__im.map.cam.k>175')
        assert js('state()===before')
    assert js('Math.abs(__im.map.cam.k-6)<.2')
    js('()=>{const a=__im.map.anchors[texas];view(a.x,a.y,320)}')
    page.mouse.wheel(0,-110)
    page.wait_for_selector('.borough canvas.survey')
    page.wait_for_timeout(850)
    page.screenshot(path=out/'pilot-inside.jpg')
    page.mouse.move(650,340)
    page.mouse.wheel(0,-400)
    page.wait_for_timeout(400)
    page.screenshot(path=out/'pilot-detail.jpg')
    page.mouse.wheel(0,640)
    page.wait_for_timeout(350)
    page.mouse.wheel(0,220)
    page.wait_for_selector('.borough',state='detached',timeout=5000)
    assert js('state()===before')
    js('__im.ui.openLocalCity(texas)')
    page.click('.borough [data-action=back]')
    assert js('state()===before')
    js("""async()=>{
      const {G,map}=__im,{S,W}=G;
      const {demolish,clearBlown}=await import('./js/bridges.js');
      const {laredoPreview}=await import('./js/laredoCrossing.js');
      const {newArmy}=await import('./js/state.js');
      const scout=newArmy(S,S.player,texas,['armor']);
      const before=laredoPreview(G,scout);
      if(before.status!=='open')throw Error('bridge unavailable');
      map.setPreview(scout,996);
      view(before.x,before.y,137);
      if(!demolish(G,S.player,texas,996).ok)throw Error('demolition');
      map.draw(performance.now());
      const closed=laredoPreview(G,scout);
      if(closed.status!=='closed'||map.preview.items[0].path?.[0]===996)throw Error('stale path');
      window.restoreBridge=()=>{clearBlown(G,texas,996);map.draw(performance.now());
        if(laredoPreview(G,scout,closed.status).status!=='restored'||map.preview.items[0].path[0]!==996)throw Error('restore')};
    }""")
    page.wait_for_timeout(500)
    page.screenshot(path=out/'pilot-closed.jpg')
    js('restoreBridge()')
    assert not errors,errors
    print('Both banks, regional corridor, city, district and zoom passed')
