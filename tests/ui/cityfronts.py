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
      window.foot=newArmy(S,S.player,tex,['infantry']);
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
        if flat:
            js('''()=>{
              const {G,ui}=__im,{W,S}=G;
              const [to,end]=W.edges[tex].filter(e=>e.to<W.P&&S.prov.o[e.to]===S.player).map(e=>e.to);
              ui.openArmy(foot);ui.command([foot],{prov:to});
              window.initial=foot.path.slice();
              ui.openArmy(foot);ui.command([foot],{prov:end},true);
              window.lastStop=end;
            }''')
            assert js('initial.length>0 && foot.path.length>initial.length && foot.path.at(-1)===lastStop')
            page.click(':is(#side,#unitbar) [data-act=stop]:visible')
            assert js('!foot.path.length && foot.priority.p===tex')
        page.keyboard.press('Escape')
        page.tap('#atlasNav [data-room]')
        assert js('(()=>{const {map}=__im;return original===JSON.stringify([map.cam,map.gv,map.globeMain,localStorage.getItem("im-mapview")])})()')
    page.locator('[data-office=world]').last.tap()
    js('__im.map.setFlat(true);__im.map.focus(tex,10)')
    page.wait_for_timeout(1100)
    diagnostics=js('''()=>{
      const m=__im.map;
      m.targetSites=true;
      const pins=m.objectives.filter(o=>o.p===tex);
      const center=m.anchors[tex];
      const ground=m.toScreen(center.x-14,center.y+6);
      const picks=[...pins.flatMap(o=>o.dot?[[o.x,o.y],o.dot]:[[o.x,o.y]]),ground].map(([x,y])=>m.pick(x,y));
      m.targetSites=false;
      return {ground,picks:picks.map(h=>[h.prov,h.army?.loc]),ok:pins.some(o=>o.half) && pins.some(o=>!o.half) &&
        picks.every(hit=>hit.prov===tex && hit.site==null)};
    }''')
    assert diagnostics['ok'],diagnostics
    js('__im.ui.openProvince(tex)')
    page.tap('#atlasNav [data-room]')
    page.tap('[data-office=militaryRoom]')
    page.tap('[data-office=radar]')
    page.tap('#atlasNav [data-room]')
    page.locator('[data-office=world]').last.tap()
    assert js('__im.map.sel===tex && __im.ui.view.p===tex')
    page.click('#side [data-act=localcity]')
    page.keyboard.press('Escape')
    assert js('__im.map.sel===tex && __im.ui.view.p===tex && !__im.ui.localCity')
    js('__im.ui.close()')
    for w,h in [(1400,850),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        js('__im.map.focus(tex,11)')
        page.wait_for_timeout(900)
        page.screenshot(path=out/f'quiet-{w}.png')
        assert js('!__im.map.siteHits.length && !__im.ui.localCity')
    js("""async()=>{
      const {G,ui}=__im,{W,S}=G;
      const {declareWar,armyDomain,transfer}=await import('./js/sim.js');
      const {newArmy}=await import('./js/state.js');
      const {tickFronts}=await import('./js/territory.js');
      S.paused=true;
      declareWar(G,W.cidx.CAN,S.player,'test');
      newArmy(S,W.cidx.CAN,tex,['infantry']);
      tickFronts(G,armyDomain,transfer);
      ui.refresh();
    }""")
    page.wait_for_selector('.front-alert button')
    assert not js('__im.ui.localCity')
    page.check('.front-alert input')
    page.click('.front-alert button')
    page.wait_for_selector('.borough.tactical')
    assert '/7 areas' in page.text_content('.borough .stock')
    assert '/6 h' in page.text_content('.borough .stock')
    assert page.is_checked('.lc-follow input')
    page.screenshot(path=out/'texas-front-mobile.png')
    page.click('.borough [data-action=back]')
    js("""async()=>{
      const {G,ui}=__im,{W,S}=G;
      const {armyDomain,transfer}=await import('./js/sim.js');
      const {newArmy}=await import('./js/state.js');
      const {tickFronts}=await import('./js/territory.js');
      window.second=W.provinces.find(q=>q.n==='Pennsylvania').id;
      newArmy(S,W.cidx.CAN,second,['infantry']);
      newArmy(S,W.cidx.CAN,tex,['infantry']);
      tickFronts(G,armyDomain,transfer);
      ui.close(); ui.openTab(null); ui.refresh();
    }""")
    assert js('__im.ui.localCity?.p===second')
    assert not page.locator('.front-alert').count()
    assert not errors,errors
    print('Wall projection, stack picker, camera restore and strategic zoom OK')
    browser.close()
