"""Campaign art and playable atlas camera presets."""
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
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-act=deskStart]')
    page.wait_for_selector('#residence:not([hidden])')
    js=page.evaluate
    js("""async()=>{
      const {G,map}=__im,{S,W}=G;
      S.paused=true;
      window.tex=W.provinces.find(q=>q.n==='Texas').id;
      const {newArmy}=await import('./js/state.js');
      newArmy(S,S.player,tex,['infantry']);
      newArmy(S,S.player,tex,['engineer']);
      const c=document.createElement('canvas').getContext('2d');
      const bad=map.paths.flatMap(({path},p)=>{
        const q=map.anchors[p];return c.isPointInPath(path,q.x,q.y,'evenodd')?[]:[p];
      });
      console.log('outside',bad.length);
      window.outside=bad;
    }""")
    assert js('outside.length')==0,js('outside')
    page.tap('[data-office=militaryRoom]')
    for flat in [True,False]:
        js("""flat=>{const {map}=__im;map.setFlat(flat);if(!flat)map.initGlobe();
          map.focus(tex,6); window.original=JSON.stringify([map.cam,map.gv,map.globeMain,localStorage.getItem('im-mapview')])}""",flat)
        page.tap('[data-office=radar]')
        js('__im.map.focus(tex,7)')
        page.wait_for_timeout(900)
        assert js('!__im.map.globeMain && __im.map.wall && !__im.map.siteHits.length')
        assert js('__im.map.objectives.filter(t=>t.p===tex&&!t.half).length===1')
        page.screenshot(path=out/'square-wall.png')
        x,y=js("""()=>{const m=__im.map,r=m.armyRects.find(r=>r.a.loc===tex),b=m.cv.getBoundingClientRect();
          return [r.cx+b.left,r.cy+b.top]}""")
        page.touchscreen.tap(x,y)
        page.wait_for_selector('#modalCard [data-m=cancel]')
        page.click('#modalCard button')
        assert js('__im.ui.view.type==="army"')
        page.keyboard.press('Escape')
        page.tap('#atlasNav [data-room]')
        assert js('(()=>{const {map}=__im;return original===JSON.stringify([map.cam,map.gv,map.globeMain,localStorage.getItem("im-mapview")])})()')
    page.locator('[data-office=world]').last.tap()
    for w,h in [(1400,850),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        js('__im.map.focus(tex,11)')
        page.wait_for_timeout(900)
        page.screenshot(path=out/f'quiet-{w}.png')
        assert js('!__im.map.siteHits.length && !__im.ui.localCity')
    assert not errors,errors
    print('Wall projection, stack picker, camera restore and strategic zoom OK')
    browser.close()
