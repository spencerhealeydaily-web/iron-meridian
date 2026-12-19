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
    page.on('console',lambda msg: errors.append(msg.text[:500]) if msg.type=='error' and
            ('Shader Error' in msg.text or 'GL_INVALID' in msg.text) else None)
    page.on("pageerror",lambda e: (errors.append(str(e)),print(e.stack,flush=True)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '127.0.0.1' in r.url else None)
    page.set_default_timeout(90000)
    page.add_init_script("localStorage.setItem('im-mapview','flat')")
    fallback=os.getenv('NO_WEBGL')=='1'
    if fallback:
        page.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type==='webgl2'?null:original.call(this,type,...args);
          }""")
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
    page.wait_for_selector('.townscene .built')
    page.wait_for_selector('.threeCity')
    page.wait_for_timeout(1200)
    assert js('''() => [...document.querySelectorAll('.townscene button:not(.gate)')].every(b=>b.ariaLabel && !b.innerText)''')
    page.wait_for_function('document.querySelector(".fromAir .survey")?.naturalWidth===1536')
    page.mouse.move(5,5)
    page.wait_for_selector("#toast div", state="detached")
    js("document.querySelector('.survey').decode()")
    # Compare the exact building pixels and the complete survey transform.
    # The outer edge of the ground also includes the blurred backdrop.
    plot=page.locator('[data-plot="1"]')
    def snapshot():
        return (plot.screenshot(animations='disabled'),
                page.locator('.survey').evaluate('(img)=>img.outerHTML'),
                plot.bounding_box())
    original=snapshot()
    for level in range(1,6):
        js(f'__im.G.S.boroughs[p].plots[1]={{id:1,level:{level}}}')
        page.wait_for_selector(f'[data-plot="1"][aria-label$="{level}"]')
        assert snapshot()==original,level
    assert not page.locator('.cityLots,.townscene img,.walkers').count()
    page.click('[data-plot="0"]')
    page.click('.parcel .baseRequests summary')
    assert page.locator('.parcel .baseRequests').is_visible()
    page.click(".parcel [data-action=close]")
    page.click('[data-action=districts]')
    assert not page.locator('.lc-sites img,.walkers').count()
    assert not errors,errors
    print("City artwork unchanged at all five levels. Capitol requests and district view OK.")
