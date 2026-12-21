"""Situation Room stations, return paths and recon tasking."""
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
    js("""async()=>{
      const {G}=__im,{S}=G;
      const {setB,newArmy}=await import('./js/state.js');
      const {declareWar}=await import('./js/sim.js');
      declareWar(G,o,mex,'test');
      setB(S,p,'airbase',1);window.wing=newArmy(S,o,p,['fighter']);
      const {sites}=await import('./js/territory.js');
      S.fronts[dest]={cityRules:1,owner:mex,sites:sites(G,dest),held:0,timer:0};
      newArmy(S,o,dest,['infantry']);
      S.recon=[{at:S.t,p:dest,summary:'Test contact',limited:false}];
    }""")
    for width in [1400,390]:
        page.set_viewport_size(dict(width=width,height=840))
        js("__im.ui.residence.show('military')")
        page.tap('.roomScene [data-office=monitor]')
        js("__im.G.S.alarm={from:mex};__im.ui.residence.refresh()")
        assert 'Early warning team' in page.inner_text('.watchRoster')
        js("__im.G.S.alarm=null;__im.ui.residence.refresh()")
        assert 'Routine watch' in page.inner_text('.watchRoster')
        assert not page.locator('.crisisWatch').count()
        def station(k):
            page.tap(f'.stationKeys [data-office={k}]')
            page.wait_for_selector(f'#drawer[data-desk={k}]:not(.hidden)')
        for key,expected in [('assessments','Test contact'),('communications','President’s agenda'),('logistics','Transport aircraft'),('nuclear','Missile readiness'),('feeds','Battle feeds')]:
            station(key)
            assert expected in page.text_content('#drawer'), key
            if key=='nuclear':
                before=js('__im.G.S.nations[o].warheads')
                page.tap('[data-act=review-release]')
                page.wait_for_selector('#modalCard [data-m=ok]')
                page.tap('#modalCard [data-m=no]')
                assert js('__im.G.S.nations[o].warheads')==before
            if key=='feeds':
                page.tap('[data-act=watch-battle]')
                page.wait_for_selector('.borough .survey')
                page.tap('.borough [data-action=back]')
                page.wait_for_selector('#drawer[data-desk=feeds]:not(.hidden)')
            page.tap('#drawer [data-act=closeTab]')
        page.tap('.signals [data-office=back]')
        page.tap('#frontWatch')
        page.tap('.agencyScreen [data-office=radar]')
        assert js('__im.map.wall&&!__im.map.globeMain')
        page.tap('#atlasNav [data-room]')
        page.tap('.roomScene [data-office=monitor]')
        station('satdesk')
        page.tap('[data-act=recon-target][data-id="'+js('String(wing.id)')+'"]')
        js('__im.ui.onMapClick({prov:p},{})')
        assert js("wing.mis?.k==='recon'"),js("wing.mis")
        js("wing.mis=null;__im.ui.setMove(false)")
    assert not errors,errors
    print('Six stations, video wall return and recon tasking passed desktop and phone')
