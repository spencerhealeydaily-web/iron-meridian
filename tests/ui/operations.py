"""Exercise the map, air transport and saved strike outcomes in a throwaway campaign."""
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
    page.add_init_script("localStorage.setItem('im-mapview','flat')")
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector(".atlasTitle")
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    js=page.evaluate
    js('__im.G.S.paused=true;__im.ui.openTab(null)')
    page.set_default_timeout(15000)
    js("""async()=>{
      const {G,ui,map}=__im;
      const {available,fields}=await import('./js/airbridge.js');
      const a=G.S.armies.find(a=>available(G,a));
      window.airID=a.id;
      window.dest=fields(G,G.S.player).find(p=>G.S.prov.o[p]===G.W.cidx.GBR);
      map.focus(a.loc,3); ui.openArmy(a);
    }""")
    page.wait_for_function('__im.map.basePins?.length')
    assert not page.is_visible('#side')
    assert page.is_visible('#unitbar [data-act=attack]')
    assert not page.locator('#side .district-list, #side .bcard, #side .service-card, #side .urow').count()
    page.click('#unitbar [data-act=army-details]')
    assert page.is_visible('#side .urow')
    page.click('#unitbar [data-act=army-details]')
    assert not page.locator('#side .urow').count()
    page.screenshot(path=out/'selected-army.png')
    page.click('#unitbar [data-act=fly]')
    page.select_option('#liftTo',str(js('dest')))
    assert 'oil' in page.inner_text('#liftQuote')
    page.screenshot(path=out/'airbridge.png')
    page.click('#modalCard [data-m=fly]')
    assert js('__im.G.S.airlifts[0].army.id===airID')
    js("""async()=>{
      const {G,ui}=__im;
      const {S,W}=G;
      const {landFlights}=await import('./js/airbridge.js');
      S.t=S.airlifts[0].t1;landFlights(G,()=>{});
      const sim=await import('./js/sim.js');
      const owner=W.cidx.MEX;
      window.target=S.nations[owner].cap;
      sim.declareWar(G,S.player,owner,'test');
      ui.openProvince(target);
    }""")
    assert js('__im.G.S.armies.some(a=>a.id===airID&&a.loc===dest)')
    page.click('#side [data-act=nuke]')
    assert 'Missile silo' in page.inner_text('#modalCard')
    page.click('#modalCard [data-m=no]')
    js("""async()=>{
      const {G,ui,map}=__im;
      const {launchNukes}=await import('./js/sim.js');
      const {S}=G,n=S.nations[S.prov.o[target]];
      n.techs.push('md1');n.interceptors=12;
      map.focus(target,3);ui.close();
      const rnd=G.rnd;
      G.rnd=()=>0;
      launchNukes(G,S.player,target,1,{yield:'tactical'});
      G.rnd=rnd;
    }""")
    page.wait_for_selector('#strikeNotice')
    assert '0 landed · 1 intercepted' in page.inner_text('#strikeNotice')
    page.click('#strikeNotice [data-act=dismiss]')
    js("""async()=>{
      const {G}=__im;
      const {launchNukes}=await import('./js/sim.js');
      const rnd=G.rnd;G.rnd=()=>.99;
      launchNukes(G,G.S.player,target,1,{yield:'tactical'});G.rnd=rnd;
    }""")
    assert '1 landed · 0 intercepted' in page.inner_text('#strikeNotice')
    page.wait_for_timeout(900)
    page.screenshot(path=out/'result.png')
    page.click('#strikeNotice [data-act=bfocus]')
    js('__im.ui.openTab("military")')
    page.click('#drawer [data-act=posture]')
    assert 'Deveselu' in page.inner_text('#modalCard')
    page.screenshot(path=out/'readiness.png')
    page.click('#modalCard [data-m=guard]')
    assert 'Guam' in page.inner_text('#modalCard')
    page.click('#modalCard [data-m=fixed]')
    assert 'Wyoming' in page.inner_text('#modalCard')
    page.click('#modalCard [data-m=fleet]')
    page.locator('#modalCard [data-m=unit]').first.click()
    assert js('__im.ui.view.type==="army"')
    js('__im.ui.openTab("military")')
    page.click('#drawer [data-act=all-strikes]')
    assert page.locator('#modalCard .strikeCard').count()==2
    assert not errors,errors
    print('Air transport, base pins, interception, hit and history OK')
    browser.close()
