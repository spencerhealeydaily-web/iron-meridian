"""One construction queue across district and province views, save, cancel and rush."""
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
    js("""async () => {
      const {G,map,ui}=__im,{S,W}=G;
      S.paused=true;
      window.p=W.provinces.find(q=>q.n==='Texas').id;
      const {setB}=await import('./js/state.js');
      const {bCost,build,rushCost}=await import('./js/sim.js');
      setB(S,p,'hospital',1);
      S.nations[S.player].money=1000;S.nations[S.player].steel=1000;
      S.prov.q[p]=[];map._siteTime=-1;
      window.idx=map.siteList(p).findIndex(s=>s.kind==='hospital');
      window.money=()=>S.nations[S.player].money;
      window.queued=()=>S.prov.q[p].filter(q=>q.k==='b'&&q.id==='hospital').length;
      window.externalBuild=()=>build(G,S.player,p,'hospital');
      window.price=()=>rushCost(G,S.player,p,0);
      window.level=async()=>{const {getB}=await import('./js/state.js');return getB(S,p,'hospital');};
      ui.openTab(null);ui.openProvince(p);
    }""")
    page.click('#side [data-act=localcity]')
    page.click('.borough [data-action=districts]')
    page.wait_for_function("document.querySelector('#localcity .lc-field')?.width>0")
    page.click('#localcity [data-cmd=build]')
    page.click('#localcity [data-act=build][data-k=hospital]')
    assert js('queued()')==1
    page.click('#localcity [data-cmd=done]')
    js('__im.ui.siteOrders(p,idx)')
    page.wait_for_selector('[data-m=site-cancel]')
    assert page.locator('[data-m=site-build]').count()==0
    assert js("""async()=>{const {packState,unpackState}=await import('./js/state.js');const {S}=__im.G;
      const save=await unpackState(await packState(S));return JSON.stringify(save.prov.q[p])===JSON.stringify(S.prov.q[p])&&save.nations[S.player].money===money();}""")
    page.screenshot(path=out/'facility-queued.png')
    page.click('[data-m=site-cancel]')
    page.wait_for_selector('[data-m=site-build]')
    assert js('queued()')==0 and js('money()')==1000
    # The other panel has submitted the project since this modal was opened.
    assert js('externalBuild().ok')
    cost_after=js('money()')
    page.click('[data-m=site-build]')
    page.wait_for_selector('[data-m=site-rush]')
    assert js('queued()')==1 and js('money()')==cost_after
    price=js('price()')
    page.click('[data-m=site-rush]')
    page.wait_for_selector('[data-m=site-build]')
    assert js('queued()')==0 and js('level()')==2
    assert abs(js('money()')-(cost_after-price))<1e-8
    page.screenshot(path=out/'facility-upgraded.png')
    page.set_viewport_size(dict(width=390,height=844))
    page.wait_for_timeout(400)
    page.screenshot(path=out/'facility-mobile.png')
    page.click('[data-m=no]')
    js("""async()=>{const {G,ui,map}=__im,{S,W}=G;
      const {setB}=await import('./js/state.js');const {build,transfer}=await import('./js/sim.js');
      const owner=W.cidx.MEX;window.captured=W.provinces.find(q=>q.c==='MEX'&&q.id!==S.nations[owner].cap).id;
      S.nations[owner].money=1000;S.nations[owner].steel=1000;
      S.prov.q[captured]=[];setB(S,captured,'hospital',1);
      if(!build(G,owner,captured,'hospital').ok)throw Error('fixture build rejected');
      S.fronts[captured]={cityRules:1};transfer(G,captured,S.player);map._siteTime=-1;
      ui.siteOrders(captured,map.siteList(captured).findIndex(s=>s.kind==='hospital'));
    }""")
    assert 'no refund' in page.inner_text('[data-m=site-cancel]')
    inherited_cash=js('money()')
    page.click('[data-m=site-cancel]')
    page.wait_for_selector('[data-m=site-build]')
    assert js('money()')==inherited_cash
    page.click('[data-m=no]')
    assert not errors,errors
    print('One shared facility queue, cancellation, stale dialog rejection, save accounting and rush passed')
    browser.close()
