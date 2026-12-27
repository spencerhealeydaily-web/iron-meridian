"""Desktop assault, neutral consent, intelligence and recall."""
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
    page = browser.new_page(viewport=dict(width=1400,height=850),has_touch=False)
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
    page.set_viewport_size(dict(width=1366,height=768))
    js("__im.ui.onMapClick({prov:dest},{})")
    assert 'Assault' in page.inner_text('.orderBrief header')
    page.click('[data-m=gather]')
    page.wait_for_selector('#drawer[data-desk=satdesk]')
    js("""async()=>{const {recordReport}=await import('./js/recon.js');const {S}=__im.G;recordReport(S,{at:S.t,p:dest,source:'Test flight',count:2,summary:'Two observed units'})}""")
    page.click('[data-act=resume-assault]')
    assert "Updated since your draft" in page.inner_text(".orderIntel")
    page.click('[data-m=advance]')
    page.click('[data-m=no]')
    assert not js('__im.G.atWar(o,mex)||a.path.length||__im.G.S.assaults?.length')
    # The commander appointment is a pure draft choice; revisit it before
    # committing the operation, and ensure the selection survives a saved plan.
    js("""async()=>{const {newArmy}=await import('./js/state.js');const {G,ui}=__im;
      window.b=newArmy(G.S,o,p,['infantry']);ui.openGroup([a,b]);ui.onMapClick({prov:dest},{});}""")
    page.get_by_text('Appoint commander',exact=True).click()
    b_id=js('b.id')
    page.click('[data-m="commander-'+str(b_id)+'"]')
    assert page.locator('[data-m="commander-'+str(b_id)+'"]').get_attribute('aria-pressed')=='true'
    page.click('[data-m=suspend]')
    js('__im.ui.resumeFieldOrder()')
    assert page.locator('[data-m="commander-'+str(b_id)+'"]').get_attribute('aria-pressed')=='true'
    page.click('[data-m=cancel]')
    assert not js('__im.G.atWar(o,mex)||a.path.length||b.path.length||__im.G.S.assaults?.length')
    js('__im.G.S.armies=__im.G.S.armies.filter(x=>x!==b);__im.ui.openArmy(a)')
    js("__im.ui.onMapClick({prov:dest},{})")
    page.click('[data-m=advance]')
    page.click('[data-m=ok]')
    assert js('__im.G.atWar(o,mex)&&a.path.includes(dest)&&__im.G.S.assaults.length===1&&__im.G.S.assaults[0].commanderId===a.id&&!!a.gen.traits')
    js("__im.ui.openTab('brief')")
    # An actual authorized operation exposes its own selectable map marker.
    js("__im.ui.openTab(null);__im.map.focus(dest,5)")
    page.wait_for_function("!!__im.map.assaultPins?.some(pin=>__im.map.pick(pin.x,pin.y).operation===pin.id)")
    js("(()=>{const m=__im.map,pin=m.assaultPins.find(pin=>m.pick(pin.x,pin.y).operation===pin.id);__im.ui.onMapClick(m.pick(pin.x,pin.y),{})})()")
    page.wait_for_selector("[data-operation-id]")
    # Open the support selection, reserve a real wing, and cancel without
    # spending any fuel or changing the paused campaign clock.
    js("""async()=>{const {G}=__im,{newArmy,setB}=await import('./js/state.js');setB(G.S,p,'airbase',3);window.supportWing=newArmy(G.S,o,p,['bomber']);window.supportTime=G.S.t;window.supportOil=G.S.nations[o].oil}""")
    page.click('[data-act=operation-support]')
    page.get_by_text('Air strike · #'+str(js('supportWing.id')),exact=True).click()
    assert "Requested" in page.inner_text("[data-operation-id]")
    assert js("__im.G.S.t===supportTime&&__im.G.S.nations[o].oil===supportOil")
    page.click('[data-act=operation-support-cancel]')
    assert "Cancelled" in page.inner_text("[data-operation-id]")
    # Authority and limits can be changed in place without moving the map or
    # replacing the active march. The same controls appear in Situation Room.
    page.wait_for_timeout(500)
    js("window.keepCamera=JSON.stringify(__im.map.cam);window.keepPath=JSON.stringify(a.path)")
    page.click('[data-act=operation-level][data-v=Presidential]')
    page.click('[data-act=operation-level][data-v=Tactical]')
    page.click('[data-act=operation-limit][data-k=loss][data-v="25"]')
    assert page.locator('[data-act=operation-level][data-v=Tactical]').get_attribute('aria-pressed')=='true'
    assert js('JSON.stringify(__im.map.cam)===keepCamera&&JSON.stringify(a.path)===keepPath')
    js("__im.ui.openTab('ops')")
    assert page.locator('[data-act=operation-limit][data-k=loss][data-v="25"]').get_attribute('aria-pressed')=='true'
    js("__im.ui.openTab('brief')")
    page.click('[data-act=operation-level][data-v=Operational]')
    js("""async()=>{const {G}=__im;const {checkAssaults}=await import('./js/assault.js');a.u[0].hp*=.5;checkAssaults(G);__im.ui.renderDrawer()}""")
    assert 'Decision required' in page.inner_text('#drawer')
    page.click('[data-act=operation-decision][data-v=delay]')
    assert js('__im.G.S.assaults[0].control.alert.due===__im.G.S.t+6')
    page.click('[data-act=operation-decision][data-v=resume]')
    page.click('[data-act=follow-assault]')
    assert js('__im.ui.view.a===a')
    js("__im.ui.openTab('brief')")
    page.click('[data-act=withdraw-assault]')
    page.click('[data-m=withdraw]')
    assert js("a.path.length===0&&__im.G.S.missionReports[0].result.includes('Withdrawal')")
    js("__im.ui.openTab(null);__im.ui.openArmy(a);__im.ui.onMapClick({prov:dest},{})")
    page.screenshot(path=out/'assaultOrder.png')
    page.click('[data-m=advance]')
    assert js('__im.G.S.assaults.length===2&&a.path[0]===dest')
    js("""async()=>{
      const {G,ui}=__im,{W,S}=G;
      const {tick,makeG}=await import('./js/sim.js');
      const {packState,unpackState}=await import('./js/state.js');
      S.armies=S.armies.filter(u=>u.loc!==dest);
      a.prog=W.edges[p].find(e=>e.to===dest).km-1;tick(G);
      if(!S.fronts[dest])throw Error("No front at gate");
      const restored=makeG(W,await unpackState(await packState(S)));
      ui.map.setG(restored);ui.setG(restored);ui.openTab("brief");
    }""")
    page.click("[data-act=follow-assault]")
    page.wait_for_selector(".borough .survey")
    page.wait_for_selector(".borough.tactical")
    assert page.locator(".tactical .position").count()==13
    for i in range(13):
        pin=page.locator(f'.tactical [data-plot="{i}"]')
        assert "Owner " in pin.get_attribute("aria-label")
        assert "control" in pin.get_attribute("aria-label")
    # The observation filter is gated by live coverage, not a camera toggle
    # that can expose otherwise unobserved units.
    mode=page.locator('.tactical [aria-label="Observation mode"]')
    page.wait_for_selector('.tactical [aria-label="Observation mode"]')
    # The initial campaign can already contain an allied sensor mission.
    # Establish an explicit no-sensor fixture before testing the denied state.
    js("""()=>{const G=__im.ui.G,S=G.S;for(const x of S.armies)
      if((x.o===S.player||G.allied(S.player,x.o))&&x.mis?.p===dest&&x.u.some(u=>['drone','swarm'].includes(u.t)))x.mis=null;
    }""")
    page.wait_for_function("document.querySelector('.tactical option[value=thermal]').disabled")
    t0=js('__im.ui.G.S.t')
    mode.select_option('night')
    assert page.locator('.borough').get_attribute('data-observation')=='night'
    page.set_viewport_size(dict(width=1920,height=1080))
    page.wait_for_timeout(500)
    mode.select_option('day')
    assert page.locator('.borough').get_attribute('data-observation')=='day'
    js("""async()=>{const G=__im.ui.G,S=G.S,{newArmy}=await import('./js/state.js');
      const {setMission}=await import('./js/airwar.js');
      window.observationDrone=newArmy(S,S.player,p,['drone']);
      const result=setMission(G,observationDrone,'interdict',dest);
      if(!result.ok)throw Error(result.msg);
    }""")
    page.wait_for_function("!document.querySelector('.tactical option[value=thermal]').disabled")
    mode.select_option('thermal')
    assert page.locator('.borough').get_attribute('data-observation')=='thermal'
    js('observationDrone.mis=null')
    page.wait_for_function("document.querySelector('.borough').dataset.observation==='day'")
    page.wait_for_selector('.cameraControls [data-camera="follow"]:not([hidden])')
    page.click('.cameraControls [data-camera="follow"]')
    assert page.locator('.cameraControls [data-camera="follow"]').get_attribute('aria-pressed')=='true'
    page.click('.cameraControls [aria-label="Reset camera"]')
    assert page.locator('.cameraControls [data-camera="follow"]').get_attribute('aria-pressed')=='false'
    assert js('__im.ui.G.S.t')==t0
    page.screenshot(path=out/'battleObservation.png')
    # The roster can include an unrelated friendly formation at the front.
    assigned=js("__im.ui.G.S.assaults.find(r=>r.ended==null).ids[0]")
    page.select_option(".tactical .builder select",str(assigned))
    page.click('.tactical [data-plot="0"]')
    page.click("[data-action=post]")
    assert "required for control" in page.inner_text(".tactical .stock")
    assert js("__im.ui.G.S.assaults.find(r=>r.ended==null).control.level==='Tactical'")
    assert js("__im.ui.G.S.assaults.find(r=>r.ended==null).events.some(e=>e.phase==='Manual order'&&e.detail.includes('#'+"+str(assigned)+"))")
    page.click("[data-action=auto]")
    assert js("__im.ui.G.S.assaults.find(r=>r.ended==null).control.level==='Operational'")
    assert js("__im.ui.G.S.assaults.find(r=>r.ended==null).events.some(e=>e.phase==='Authority'&&e.detail==='Operational')")
    page.click(".borough [data-action=back]")
    assert not errors,errors
    print('Diplomatic approval, intel, follow, withdrawal and wartime authorization passed')
