"""Stack selection, previews, cancellation and armor at desktop sizes."""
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
    page = browser.new_page(viewport=dict(width=1400,height=850),has_touch=False)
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
        const {G,map,ui}=__im;
        const {newArmy}=await import('./js/state.js');
        window.armor=newArmy(G.S,o,p,['armor']);
        ui.residence.show('military');ui.residence.act('radar');
    }""")
    for width,height in [(1366,768),(1920,1080)]:
        page.set_viewport_size(dict(width=width,height=height))
        js("__im.ui.close();__im.map.cam.k=1;__im.map.focus(p,4)")
        page.wait_for_timeout(400)
        page.wait_for_function("__im.map.armyRects.some(r=>r.a===armor&&r.stack.includes(a))")
        x,y=js("""()=>{const {map}=__im,r=map.armyRects.find(r=>r.a===armor);return [r.cx,r.cy+map.cv.getBoundingClientRect().top]}""")
        page.mouse.click(x,y)
        page.click('#modalCard [data-m="'+str(js('armor.id'))+'"]')
        assert js('__im.ui.view?.a===armor')
        js("__im.map.focus(dest,5)")
        page.wait_for_timeout(450)
        x,y=js("""()=>{
          const {map}=__im,top=map.cv.getBoundingClientRect().top;
          for(let y=map.vh/2-80;y<map.vh/2+80;y+=6)for(let x=map.vw/2-80;x<map.vw/2+80;x+=6){
            const hit=map.pick(x,y);
            if(hit.prov===dest&&!hit.army)return [x,y+top];
          }
        }""")
        for intent,title in [("encircle","Encircle"),("siege","Siege"),("raid","Raid"),("blitz","Blitz")]:
            page.mouse.click(x,y)
            page.wait_for_selector('.orderBrief')
            assert page.locator('#modalCard [data-m=advance]').count()==1
            assert page.locator('#modalCard [data-m=advance]').bounding_box()['y']<height-30
            page.click('.orderBrief summary')
            page.click('[data-m=intent-'+intent+']')
            assert title in page.inner_text('.orderBrief header')
            assert page.is_disabled('[data-m=intent-occupy]')
            if intent=='raid':
                assert 'automatic return' in page.inner_text('.orderBrief').lower()
            elif intent!='blitz':
                assert 'corridor' in page.inner_text('.orderBrief').lower()
                assert 'no automatic capture' in page.inner_text('.orderBrief').lower() if intent=='siege' else 'no ownership transfer' in page.inner_text('.orderBrief').lower()
            page.click('[data-m=cancel]')
            assert js('__im.ui.view?.a===armor&&!armor.path.length&&!__im.G.atWar(o,mex)')
    page.mouse.click(x,y)
    page.click('.orderBrief summary')
    page.click('[data-m=intent-blitz]')
    page.click('[data-m=advance]')
    page.click('[data-m=ok]')
    assert js('armor.burst&&__im.G.S.assaults[0].kind==="blitz"')
    assert not errors,errors
    print('Mouse stack, destination, containment previews, cancellation, reopen and Blitz passed at both sizes')
