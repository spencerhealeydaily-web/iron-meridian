"""State business, emergency continuity, captions and touch navigation."""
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
    browser = pw.chromium.launch(args=['--disable-gpu'],executable_path=os.getenv('CHROME'))
    page = browser.new_page(reduced_motion='reduce',viewport=dict(width=1400,height=850),has_touch=True)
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
    js("__im.ui.residence.show('civil')")
    assert page.locator('.dutyStrip').is_visible()
    assert 'Distant traffic' in page.text_content('.dutyStrip')
    assert page.locator('.deskStandard').count()==1
    assert js("getComputedStyle(document.querySelector('.dutyStrip span')).animationName==='none'")
    js("__im.G.S.alarm={from:mex};__im.ui.residence.refresh()")
    assert page.locator('#residence.shelter').count()==1
    js("__im.G.S.alarm=null;__im.ui.residence.refresh()")
    assert page.locator('#residence.shelter').count()==0
    if page.locator('#audience').count(): page.keyboard.press('Escape')
    page.tap('.roomScene [data-office=brief]')
    page.tap('button[data-dest=business]')
    page.tap('[data-key=start]')
    page.tap('[data-key=territorial]')
    assert js("__im.G.S.business.doctrine==='territorial'")
    page.set_viewport_size(dict(width=390,height=840))
    page.tap('[data-key=reserve]')
    page.tap('[data-key=publish]')
    assert js("__im.G.S.business.latest.includes('Breaking')")
    page.select_option('#summitHost',str(js('mex')))
    page.tap('[data-key=relief]')
    assert js("__im.G.S.business.trip.stage==='Motorcade'")
    assert js("document.querySelector('#drawer').scrollWidth<=document.querySelector('#drawer').clientWidth+1")
    page.keyboard.press('Escape')
    page.route('**/assets/offices/beijing.webp',lambda route:route.abort())
    js("__im.G.S.player=__im.G.W.cidx.CHN;__im.ui.residence.show('civil')")
    page.wait_for_selector('.missingRoom')
    page.tap('.roomScene [data-office=window]')
    page.tap('[data-office=skyline]')
    assert 'Zhongnanhai' in page.text_content('.outlook strong')
    page.tap('.outlook [data-office=back]')
    page.tap('.roomScene [data-office=brief]')
    page.wait_for_selector('#drawer:not(.hidden)')
    page.route('**/assets/aerial/river.png',lambda route:route.abort())
    js('''() => {
        const {ui,G}=__im;G.S.player=o;ui.residence.leave(false);
        const context=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(t,...args){return t==='webgl2'?null:context.call(this,t,...args)};
        ui.openLocalCity(p);
    }''')
    page.wait_for_selector('.ground.noGPU.missingSurvey')
    page.locator('.townscene [data-plot="0"]').focus()
    page.keyboard.press('Enter')
    page.wait_for_selector('[data-action=close]')
    page.tap('[data-action=close]')
    page.tap('.borough [data-action=back]')
    assert not errors,errors
    print('Office watch, shelter, press, cabinet, travel and touch passed')
