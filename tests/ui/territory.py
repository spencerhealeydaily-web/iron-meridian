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
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.wait_for_timeout(1200)
    js=page.evaluate
    js("""async () => {
        const {G,map,ui}=window.__im, sim=await import('./js/sim.js');
        G.S.paused=true;
        const a=G.S.armies.find(a=>a.o===G.S.player && sim.armyDomain(a)==='land');
        window.army=a; map.focus(a.loc,6); ui.openArmy(a);
    }""")
    assert js('!__im.ui.moveMode && !__im.map.preview && !__im.map.hoverOrder({prov:1})')
    page.locator('#side [data-act=move]').click()
    assert js('__im.ui.moveMode && !!__im.map.hoverOrder({prov:1})')
    page.keyboard.press('Escape')
    assert js('!__im.ui.moveMode && !__im.map.preview && __im.ui.selected()[0]===army')
    page.locator('#side [data-act=attack]').click()
    assert js('__im.ui.attackMode && __im.map.targetSites && !__im.map.hoverOrder({prov:1}) && !__im.map.preview')
    js('() => __im.map.draw(performance.now())')
    page.locator('#moveCancel').click()
    assert js('!__im.ui.moveMode && !army.path.length')
    page.screenshot(path=out/'inspect.png')
    js("""() => { const {ui,map,G}=__im; ui.close();
        window.region=G.W.provinces.find(q=>q.n.includes('Trentino')).id;
        map.cam.k=1;map.focus(region,5); }""")
    page.wait_for_timeout(700)
    page.screenshot(path=out/'regional.png')
    js("""() => {const {ui,map,G}=__im; window.p=G.W.provinces.find(q=>q.n==='Pennsylvania').id;
      ui.openProvince(p); map.cam.k=1; map.focus(p,18); }""")
    page.wait_for_timeout(1000)
    assert js('__im.map.siteHits.length>0')
    assert js("""async () => { const {buildingImgSrc}=await import('./js/art.js');
      const {BLD_ORDER}=await import('./js/data.js');
      for(const k of BLD_ORDER) {
        const urls=[1,2,3].map(i=>buildingImgSrc(k,i));
        if(new Set(urls).size!==3) return false;
        await Promise.all(urls.map(src=>{const im=new Image();im.src=src;return im.decode()}));
      } return true; }""")
    page.screenshot(path=out/'province.png')
    assert js("""() => {
        const {map}=__im, points=map.districtPoints(p);
        const c=document.createElement('canvas').getContext('2d');
        return points.every(([x,y])=>c.isPointInPath(map.paths[p].path,x,y,'evenodd'))
            && points===map.districtPoints(p);
    }""")
    js('() => { const {ui,map}=__im; ui.close(); map.cam.k=1; map.focus(p,1.35); map.invalidate(); }')
    page.wait_for_timeout(500)
    assert js('!__im.map.siteHits.length')
    page.screenshot(path=out/'strategic.png')
    # Stage an incursion without altering any saved campaign.
    js("""async () => {
      const {G,ui,map}=__im, S=G.S;
      const sim=await import('./js/sim.js'), state=await import('./js/state.js');
      const {tickFronts}=await import('./js/territory.js');
      const enemy=G.W.cidx.CAN;
      sim.declareWar(G,enemy,S.player,'test');
      S.armies=S.armies.filter(a=>a.loc!==p);
      const invader=state.newArmy(S,enemy,p,['infantry']);
      invader.priority={p,i:1};
      for(let i=0;i<18 && !S.fronts[p]?.share;i++) tickFronts(G,sim.armyDomain,sim.transfer);
      ui.openProvince(p); map.focus(p,14); map.invalidate();
    }""")
    page.wait_for_timeout(1500)
    assert js('__im.G.S.fronts[p].share>0 && __im.G.S.prov.o[p]===__im.G.S.player')
    page.screenshot(path=out/'incursion.png')
    js("""async () => {
      const {G,ui,map}=__im;
      const sim=await import('./js/sim.js');
      const {tickFronts}=await import('./js/territory.js');
      army.loc=p; ui.openArmy(army);
      tickFronts(G,sim.armyDomain,sim.transfer); ui.renderSide();
    }""")
    # Use the actual sprite on the canvas, with no targeting mode active.
    js("() => {const {ui,map}=__im; ui.close(); map.sel=p; map.focusDistrict(p,1)}")
    page.wait_for_function("__im.map.siteHits.some(h=>h.p===p && h.i===1 && h.size>=34 && Math.abs(h.x-__im.map.vw/2)<5)")
    x,y=js("""() => {
      const {map}=__im, h=map.siteHits.find(h=>h.p===p && h.i===1);
      const r=map.cv.getBoundingClientRect();
      return [r.left+h.x,r.top+h.y-h.size*.32];
    }""")
    page.mouse.click(x,y)
    page.locator('#district-army').select_option(value=str(js('army.id')))
    page.locator('#modalCard [data-m=site]').click()
    assert js('army.priority.i===1 && army.priority.p===p')
    js("""async () => {
      const {G,ui}=__im, sim=await import('./js/sim.js');
      const {tickFronts}=await import('./js/territory.js');
      tickFronts(G,sim.armyDomain,sim.transfer);
      ui.openArmy(army);
    }""")
    assert js('army.march.to===1 && army.march.progress>0')
    page.locator('#side [data-act=priority][data-i="1"]').click()
    assert js('army.priority.i===1 && army.priority.p===p')
    page.locator('#side [data-act=priority][data-i="-1"]').click()
    assert js('!army.priority')
    page.locator('#side [data-act=stop]').click()
    assert js('!army.path.length && !__im.ui.moveMode')
    page.set_viewport_size(dict(width=390,height=844))
    js('() => { __im.ui.openArmy(army); __im.map.focus(army.loc,8); }')
    page.locator('#side [data-act=move]').tap()
    page.locator('#moveCancel').tap()
    assert js('!__im.ui.moveMode && !army.path.length')
    page.screenshot(path=out/'phone.png')
    print('ERRORS',errors)
    assert not errors
    browser.close()
    server.shutdown()
