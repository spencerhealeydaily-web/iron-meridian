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
    page.set_default_timeout(30000)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.click('[data-act=deskStart]')
    page.wait_for_selector('#residence:not([hidden])')
    js=page.evaluate
    js('__im.G.S.paused=true')
    page.set_default_timeout(15000)
    js('__im.ui.openTab("brief")')
    page.locator(".exInbox button:visible").first.click()
    page.click('button[data-response=ask]')
    assert 'Confidence' in page.inner_text('.exRecord')
    page.click('[data-response=later]')
    page.locator(".exInbox button:visible").first.click()
    assert 'Confidence' in page.inner_text('.exRecord')
    page.click('[data-response=pledge0]')
    assert 'I disagree' in page.inner_text('.exRecord')
    page.click('[data-response=finish]')
    js("""async()=>{
      const {G,ui}=__im,{S,W}=G;
      const {officeTick}=await import('./js/presidency.js');
      window.runAgenda=()=>{officeTick(G);ui.refresh()};
      S.presidency.nextCall=0;
      S.offers=[{id:500,from:S.player===W.cidx.GBR?W.cidx.USA:W.cidx.GBR,t:S.t,text:'Trade talks',type:'trade'}];
      runAgenda();
    }""")
    page.locator(".exInbox button:visible").first.click()
    page.click('[data-response=answer]')
    assert "Relations +2" in page.inner_text(".exRecord")
    page.keyboard.press('Escape')
    assert js('__im.ui.tab==="brief"')
    js("""()=>{
      const {G,ui}=__im,{S,W}=G;
      window.pr=S.nations[S.player].cap;
      S.fronts[pr]={cityRules:1,owner:S.player,capital:true,held:9,timer:1,sites:[{kind:'transport',owner:W.cidx.GBR}]};
      runAgenda();
    }""")
    page.wait_for_selector('#executiveMeeting')
    assert 'under attack' in page.inner_text('.exRecord')
    page.set_viewport_size(dict(width=390,height=844))
    assert js('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth')
    js('delete __im.G.S.fronts[pr]')
    page.tap('[data-response=finish]')
    assert js('__im.ui.tab==="brief"')
    assert not errors,errors
    print('Morning questions, postpone, leader call and emergency return OK')
