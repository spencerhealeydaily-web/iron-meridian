"""Isolated, disposable test campaign. Never writes accounts or server saves."""
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from pathlib import Path

handler=partial(SimpleHTTPRequestHandler,directory=Path(__file__).resolve().parents[2]/'game')
out=Path(__file__).parent/'out'
out.mkdir(exist_ok=True)
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    url=sys.argv[1] if len(sys.argv)>1 else f'http://127.0.0.1:{server.server_port}/'
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'))
    page=browser.new_page(viewport=dict(width=1440,height=900),has_touch=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(45000)
    page.goto(url,wait_until='domcontentloaded')
    page.click('[data-act=deskStart]')
    page.wait_for_selector('#residence:not([hidden])')
    js=page.evaluate
    js('__im.G.S.paused=true')
    def office(k):
        page.locator(f'[data-office="{k}"]:visible').first.tap()
    office('militaryRoom')
    office('operations')
    page.fill('.agencyScreen input','Texas')
    page.tap('[data-sector]')
    page.tap('.borough [data-action=districts]')
    assert not page.locator('#localcity [data-lot]').count()
    page.tap('#localcity [data-cmd=build]')
    facility=page.locator('#localcity aside [data-act=build]:enabled').first
    key=facility.get_attribute('data-k')
    facility.tap()
    assert js('key=>__im.G.S.prov.q.some(q=>q.some(j=>j.id===key))',key)
    page.tap('#localcity aside [data-act=cancelI]')
    page.keyboard.press('Escape')
    page.keyboard.press('Escape')
    assert page.input_value('.agencyScreen input')=='Texas'
    office('back')
    office('monitor')
    office('incidents')
    page.wait_for_selector('#drawer:not(.hidden)')
    page.mouse.click(8,112)
    assert page.is_visible('.signals') and not page.is_visible('#drawer')
    office('back')
    office('radar')
    page.wait_for_selector('body.radar-mode')
    page.wait_for_timeout(1100)
    page.screenshot(path=out/'watchfloor.png')
    js("""async()=>{
      const {G,ui,map}=__im,{W,S}=G;
      const {newArmy}=await import('./js/state.js');
      const {refreshWars}=await import('./js/sim.js');
      const p=S.nations[S.player].cap, enemy=W.cidx.MEX;
      S.wars.push([S.player,enemy,S.t]); refreshWars(G);
      window.wing=newArmy(S,S.player,p,['fighter','loiter']);
      window.target=newArmy(S,enemy,p,['armor']);
      ui.openArmy(wing);
    }""")
    assert page.locator('#side [data-k=patrol]').count()==1
    page.tap('#side [data-act=sortie][data-id="'+str(js('target.id'))+'"]')
    assert js('wing.u.length===1 && __im.G.S.armies.some(a=>a.mis?.targetId===target.id)')
    page.keyboard.press('Escape')
    page.tap('#atlasNav [data-room]')
    page.wait_for_selector('#residence[data-room=military]:visible')
    page.set_viewport_size(dict(width=390,height=844))
    office('monitor')
    page.wait_for_timeout(900)
    page.screenshot(path=out/'watchfloor-touch.png')
    assert js("document.querySelector('.signals').scrollWidth <= document.querySelector('.signals').clientWidth+2")
    office('back')
    page.set_viewport_size(dict(width=1440,height=900))
    office('military')
    page.click('[data-act=post-force]')
    page.select_option('#postHost',str(js('__im.G.W.cidx.CAN')))
    army=page.input_value('#postArmy')
    assert 'game hours' in page.inner_text('#postQuote')
    page.click('[data-m=send]')
    assert js('id=>__im.G.S.armies.find(a=>a.id===+id).path.length>0',army)
    assert not errors,errors
    print('Open lot, queue, cancel, room stack, intelligence, radar, drone orders and foreign deployment OK',url)
    browser.close()
