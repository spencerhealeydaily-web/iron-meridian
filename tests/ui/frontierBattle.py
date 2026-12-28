"""Frontier map reports and walkable flagship deck, through the game UI."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parents[2] / 'game')
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    page = browser.new_page(viewport=dict(width=1366,height=768), reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(25000)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-c=USA]')
    page.click('[data-act=start]')
    page.wait_for_function('!!window.__im?.G?.S')
    page.evaluate("""async()=> {
      const {G,ui}=__im; const {S}=G; const P=S.player;S.paused=true;
      const {recordFleetBattle,battleSide}=await import('./js/fleetBattle.js');
      const me=battleSide(P,{warship:3}), foe=battleSide(G.W.cidx.MEX,{warship:2});
      recordFleetBattle(S.cos,P,'mars',S.t,0,[me,foe],[me,foe]);
      recordFleetBattle(S.eg,P,'acen',S.t,120,[me,foe],[me,foe]);
      S.cos.flag[P]={name:'Test command',at:'leo'};
      const orig=CanvasRenderingContext2D.prototype.fillText;
      window.battleLabels=[];
      CanvasRenderingContext2D.prototype.fillText=function(label,...args){if(label==='FLEET BATTLE'||label==='FLEET REPORT') battleLabels.push(label);return orig.call(this,label,...args);};
      ui.front.toggle(true);ui.front.setBody('sys');
    }""")
    page.wait_for_function("battleLabels.includes('FLEET BATTLE')")
    page.click('[data-f=bridge]')
    page.wait_for_selector('dialog[open] canvas')
    assert 'Walk to a marked console' in page.inner_text('[data-room-status]')
    for _ in range(5):page.keyboard.press('ArrowUp')
    # The central table blocks the direct approach; go around its left side.
    for _ in range(12):page.keyboard.press('ArrowLeft')
    for _ in range(8):page.keyboard.press('ArrowUp')
    assert 'Solar command' in page.inner_text('[data-room-status]')
    page.keyboard.press('Enter')
    page.wait_for_function('!document.querySelector("dialog[open]")')
    assert page.evaluate("__im.ui.front.body")=='sys'
    # Set up an owned origin, friendly destination and an available transport.
    page.evaluate("""()=>{
      const {G,ui}=__im,{S}=G,P=S.player;
      const a=S.cos.sites.find(s=>s.b==='luna'&&s.r==='ice'),b=S.cos.sites.find(s=>s.b==='mars');
      Object.assign(a,{o:P,lvl:2});Object.assign(b,{o:P,lvl:2});S.nations[P].money+=10;
      S.cos.fleets.push({id:S.cos.next++,o:P,at:'luna',dest:null,ships:{transport:1,lander:0,warship:0,torch:0}});
      window.fromSite=a.id;window.toSite=b.id;ui.front.refresh(true);
    }""")
    source=page.evaluate("fromSite");destination=page.evaluate("toSite")
    page.click(f'[data-f=trade-origin][data-id="{source}"]')
    page.click(f'[data-f=trade-start][data-id="{destination}"][data-escort=no]')
    assert page.evaluate("__im.G.S.cos.tradeRoutes[0].status")=='outbound'
    assert 'aboard' in page.inner_text('#fpanel')
    page.click('[data-f=trade-stop]')
    assert page.evaluate("__im.G.S.cos.tradeRoutes[0].stop")
    page.evaluate("battleLabels=[];__im.ui.front.setBody('deep')")
    page.wait_for_timeout(400)
    assert page.evaluate("battleLabels.length") == 0
    page.evaluate("__im.G.S.t+=120")
    page.wait_for_function("battleLabels.includes('FLEET REPORT')")
    page.set_viewport_size(dict(width=1920,height=1080))
    assert not errors, errors
    browser.close()
print('ALL OK')
