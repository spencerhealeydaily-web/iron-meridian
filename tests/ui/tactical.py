"""Desktop Situation Room map, selection and camera restoration."""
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
    for width,height in [(1366,768),(1920,1080)]:
        page.set_viewport_size(dict(width=width,height=height))
        js("__im.ui.residence.show('military')")
        before=js("({...__im.map.cam})")
        page.click('.roomScene [data-office=radar]')
        page.wait_for_selector('#wallControls')
        page.wait_for_timeout(800)
        page.screenshot(path=out/f'tactical-{width}.png')
        assert page.is_visible('#wallKey')
        page.mouse.move(260,330)
        coords=page.text_content('#wallPosition')
        page.mouse.move(410,380)
        assert coords!=page.text_content('#wallPosition')
        for layer in ['cities','goals','terrain']:
            button=page.locator(f'[data-layer={layer}]')
            button.click()
            assert button.get_attribute('aria-pressed')=='false'
            button.click()
        page.click('[data-layer=bases]')
        page.wait_for_function('!__im.map.basePins.length')
        page.click('[data-layer=bases]')
        js('__im.map.focus(p,6)')
        page.wait_for_timeout(550)
        page.screenshot(path=out/f'texas-{width}.png')
        # A counter on a province must leave its objective independently selectable.
        assert js('''() => {
          const m=__im.map, pin=m.objectives.find(q=>q.p===p&&!q.half);
          return !!pin && m.pick(pin.x,pin.y).prov===p;
        }''')
        js("__im.map.fitWorld();__im.map.invalidate()")
        page.wait_for_timeout(350)
        page.mouse.move(430,340)
        z=js('__im.map.cam.k')
        page.mouse.wheel(0,-300)
        page.wait_for_function(f'__im.map.cam.k>{z}')
        x=js('__im.map.cam.x')
        page.mouse.down()
        page.mouse.move(545,384,steps=8)
        page.mouse.up()
        assert abs(js('__im.map.cam.x')-x)>40
        page.click('#atlasNav [data-level="0"]')
        page.wait_for_timeout(600)
        page.screenshot(path=out/f'global-{width}.png')
        assert js('__im.map.cam.k<1')
        js("__im.map.focus(p,6)")
        page.wait_for_function('__im.map.armyRects.some(r=>r.a===a&&Math.abs(r.cx-innerWidth/2)<200)')
        x,y=js('()=>{const r=__im.map.armyRects.find(r=>r.a===a);return [r.cx,r.cy+__im.map.cv.getBoundingClientRect().top]}')
        page.mouse.click(x,y)
        page.wait_for_timeout(500)
        if page.locator('#modalCard [data-m="'+str(js('a.id'))+'"]').is_visible():
            page.click('#modalCard [data-m="'+str(js('a.id'))+'"]')
        page.wait_for_function('__im.ui.view?.a===a')
        assert not js('a.path.length')
        page.wait_for_selector('.wallOrders')
        page.screenshot(path=out/f'formation-{width}.png')
        if width==1366:
            page.set_viewport_size(dict(width=390,height=844))
            page.wait_for_timeout(500)
            page.screenshot(path=out/'table-mobile.png')
            for btn in page.locator('.wallOrders button, #wallControls button').all():
                box=btn.bounding_box()
                assert box and box['x']>=0 and box['x']+box['width']<=391,box
            page.set_viewport_size(dict(width=width,height=height))
        page.click('.wallOrders [data-act=move]')
        assert js('__im.ui.moveMode')
        page.click('.wallOrders [data-act=stop]')
        assert js('!__im.ui.moveMode && a.priority.p===p')
        js('''async()=>{const {newArmy}=await import('./js/state.js');
            const {G,map}=__im;
            const gate=map.siteList(p).findIndex(s=>s.kind==='transport');
            window.wing=newArmy(G.S,o,p,['infantry']);
            a.site=wing.site=gate;
        }''')
        page.click('.wallOrders [data-ub=flank]')
        page.select_option('#wallWing',str(js('wing.id')))
        for goal in page.locator('#wallGoal option').all():
            page.select_option('#wallGoal',goal.get_attribute('value'))
            if page.inner_text('#wallPlan').startswith('#'):break
        assert 'lead' in page.inner_text('#wallPlan')
        page.click('#modalCard [data-m=send]')
        assert js('a.priority.order==="flank" && a.priority.team===wing.priority.team')
        page.keyboard.press('Escape')
        page.wait_for_function('!__im.ui.view')
        page.keyboard.press('Escape')
        page.wait_for_selector('#residence[data-room=military]:visible')
        assert not js('__im.map.wall')
        assert js('({...__im.map.cam})')==before
    assert not errors,errors
    print('Tactical wall passed both desktop sizes')
