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
    assert not page.locator('[data-tools]').count()
    page.tap('[data-office=militaryRoom]')
    page.tap('[data-office=commander]')
    def speak(line):
        page.fill('.conference input',line)
        page.press('.conference input','Enter')
    speak('How much fuel do we have?')
    page.wait_for_selector('.conference .player + .office',timeout=6000)
    page.screenshot(path=out/'commander-call.png')
    page.click('[data-m=leave]')
    js("""()=>{
        window.SpeechRecognition=class {
            start(){window.openMic=this;}
            abort(){window.openMic=null;}
        };
        window.speechSynthesis.speak=u=>window.replyVoice=u;
    }""")
    page.tap('[data-office=commander]')
    assert 'How much fuel' in page.inner_text('.conference [role=log]')
    page.click('[data-m=auto]')
    js("""()=>{
        window.originalMic=openMic;
        openMic.onresult({results:[{isFinal:true,0:{transcript:'How long will that last?'}}]});
    }""")
    page.wait_for_function('!!window.replyVoice')
    js('replyVoice.onend()')
    assert js('openMic!==originalMic')
    page.click('[data-m=auto]')
    assert js('openMic===null')
    page.click('[data-m=clear]')
    assert page.locator('.conference .player').count()==0
    page.click('[data-m=leave]')
    js("delete window.speechSynthesis.speak;delete window.SpeechRecognition")
    page.locator('[data-office=world]').last.click()
    js('__im.ui.openDiplo(__im.G.W.cidx.ISR)')
    page.click("[data-act=propose][data-t=alliance]")
    assert page.is_disabled("[data-m=proceed]")
    speak("We offer mutual defense")
    assert page.is_disabled("[data-m=proceed]")
    speak("We can commit support")
    page.wait_for_selector("[data-m=proceed]:enabled")
    page.click("[data-m=leave]")
    page.click('[data-act=summit]')
    assert 'Israel' in page.text_content('.conference h2')
    speak('What do you need from us?')
    speak('Can we discuss trade?')
    page.wait_for_selector('[data-m=proceed]:enabled',timeout=8000)
    page.click('[data-m=proceed]')
    js("""async()=>{
        const {G,ui}=__im,{S,W}=G;
        ui.openTab(null);
        const {declareWar}=await import('./js/sim.js');
        declareWar(G,S.player,W.cidx.CAN,'test');
        window.nukes=ui.me.warheads;
        window.aim=S.nations[W.cidx.CAN].cap;
        window.SpeechRecognition=class {
          start(){window.speech=this;}
          abort(){}
        };
        ui.nukeModal(aim)
    }""")
    page.click('#modal [data-m=ok]',timeout=8000)
    assert not page.locator('.conference input').count()
    def voice(line):
        page.click('[data-m=mic]')
        js("t=>speech.onresult({results:[{isFinal:true,0:{transcript:t}}]})",line)
    voice('Go ahead')
    assert page.is_disabled('[data-m=proceed]')
    voice('What are the risks?')
    voice('I understand the risks')
    assert page.is_enabled('[data-m=proceed]')
    assert js('__im.ui.me.warheads===nukes')
    page.click('[data-m=leave]')
    assert js('__im.ui.me.warheads===nukes')
    js("""async()=>{
      const {ui,G}=__im,{W,S}=G;
      const {newArmy}=await import('./js/state.js');
      const p=W.provinces.find(q=>q.n==='Texas').id;
      window.a=newArmy(S,S.player,p,['infantry']);
      window.dest=W.edges[p].find(e=>S.prov.o[e.to]===S.player).to;
      ui.openArmy(a);ui.onMapClick({prov:dest},{});
    }""")
    page.click('[data-m=advance]')
    assert js('a.path.at(-1)===dest')
    js("""async()=>{
      const {G,ui}=__im;
      const {cardsOf,DECK}=await import('./js/cards.js');
      const C=cardsOf(G);
      C.open=[{k:'protest',id:++C.n,exp:G.S.t+24,...DECK.find(d=>d.k==='protest').make(G)}];
      ui.openTab('ops');
    }""")
    page.click('#drawer [data-act=cardGo][data-k="1"]')
    voice('Proceed')
    assert page.is_disabled('[data-m=proceed]')
    voice('What are the risks?')
    voice('Proceed')
    page.screenshot(path=out/'review.png')
    page.click('[data-m=proceed]')
    assert js('__im.G.S.cards.pending.some(item=>item.choice==="Send in the police")')
    js('__im.ui.openTab("brief")')
    assert 'Report due' in page.inner_text('#drawer')
    assert not errors,errors
    print('Room commander, leader dialogue, simulated speech interlock, stand down and one-tap destination OK')
    browser.close()
