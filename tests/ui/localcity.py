"""Province inspection, construction orders, objective targeting and small screens."""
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
      const state=await import('./js/state.js');
      state.setB(S,p,'steelmill',1);
      map._siteTime=-1;
      window.idx=map.siteList(p).findIndex(s=>s.kind==='steelmill');
      ui.openTab(null);ui.openProvince(p);
    }""")
    page.click('#side [data-act=localcity]')
    page.click('.borough [data-action=districts]')
    page.wait_for_function("document.querySelector('#localcity .lc-field')?.width>0")
    page.wait_for_timeout(900)
    page.screenshot(path=out/'localcity.png')
    page.click('#localcity [data-cmd=build]')
    page.click('#localcity [data-act=build][data-k=steelmill]')
    assert js('__im.G.S.prov.q[p].some(q=>q.id==="steelmill")')
    page.click('#localcity [data-act=cancelI]')
    page.click('#localcity [data-cmd=done]')
    page.click(f'#localcity [data-site="{js("idx")}"]')
    page.click('[data-m=site-build]')
    assert js('__im.G.S.prov.q[p].some(q=>q.id==="steelmill")')
    page.click('[data-m=no]')
    page.mouse.click(700,404)
    page.wait_for_selector('.district-order')
    assert 'Steel mill' in page.inner_text('.site-management')
    page.click('[data-m=site]')
    assert js('__im.G.S.armies.some(a=>a.priority?.p===p && a.priority.i===idx)')
    page.click('#localcity [data-cmd=out]')
    page.mouse.move(550,370)
    page.mouse.down()
    page.mouse.move(640,390)
    page.mouse.up()
    page.set_viewport_size(dict(width=390,height=840))
    page.click('#localcity [data-cmd=fit]')
    page.screenshot(path=out/'localcity-mobile.png')
    page.click('#localcity [data-cmd=back]')
    assert page.locator('#localcity').count()==0
    page.set_viewport_size(dict(width=1400,height=850))
    for name in ['Pennsylvania','Massachusetts']:
        js("name=>__im.ui.openLocalCity(__im.G.W.provinces.find(q=>q.n===name).id)",name)
        page.wait_for_timeout(800)
        page.screenshot(path=out/f'{name}.png')
        page.keyboard.press('Escape')
        assert not page.locator('#localcity').count()
    page.set_viewport_size(dict(width=390,height=840))
    js("""() => {
      const {G,map,ui}=__im;
      const dest=G.W.provinces.find(q=>q.c==='MEX').id;
      ui.openProvince(dest);
    }""")
    page.click('#side [data-act=localcity]')
    page.wait_for_selector('.fromAir .survey')
    assert not page.is_visible('.borough [data-action=defend]')
    page.tap('.borough [data-plot="0"]')
    page.wait_for_selector('.district-order')
    assert page.locator('[data-m=auto]').is_visible()
    assert not page.locator('.site-management').count()
    assert not errors,errors
    print('Local city checks complete')
    browser.close()
