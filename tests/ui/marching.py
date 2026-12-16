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
      const {G,ui,map}=__im, {W,S}=G;
      S.paused=true;
      window.sim=await import('./js/sim.js');
      const {newArmy,setB}=await import('./js/state.js');
      window.p=W.provinces.find(q=>q.n==='Texas').id;
      S.armies=S.armies.filter(a=>a.loc!==p);
      setB(S,p,'hospital',1);setB(S,p,'renew',1);
      map._siteTime=-1;
      window.a=newArmy(S,S.player,p,['infantry']);
      a.u[0].hp=sim.maxHP(S.nations[a.o],'infantry')*.82;a.sup=1;
      window.idx=map.siteList(p).findIndex(s=>s.kind==='hospital');
      ui.openArmy(a);map.focusDistrict(p,idx);
    }""")
    js("""async () => {
      const {ui,map,G}=__im;
      const {tickFronts}=await import('./js/territory.js');
      const {orderStrength,badge}=await import('./js/forces.js');
      window.count=orderStrength([a]); window.short=badge(a.u);
      window.message='';
      const toast=ui.toast.bind(ui);
      ui.toast=(text,...args)=>{message=text;toast(text,...args)};
      ui.orderMoves([a],p,false,idx);
      tickFronts(G,sim.armyDomain,sim.transfer);
      ui.openArmy(a); ui.refresh();
    }""")
    assert js("message.includes(count) && !!a.march && a.u.length===1")
    page.wait_for_timeout(900)
    assert js("document.querySelector('.ub-n').textContent===short && document.querySelector('.ub-cn').textContent===short && document.querySelector('.ub-do').textContent.includes(count)")
    assert js("""() => {
      const ctx=document.createElement('canvas').getContext('2d');
      let ranks=0, label='';
      ctx.drawImage=()=>ranks++; ctx.fillText=t=>label=t;
      __im.map.drawFigure(ctx,a,75,60,12,true,true,'friend');
      return ranks>1 && ranks<=12 && label===count;
    }""")
    page.screenshot(path=out/'marching.png')
    print(js('count'), 'marching OK')
    assert not errors,errors
    browser.close()
    server.shutdown()
