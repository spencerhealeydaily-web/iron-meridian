"""Regression test for changed flank orders in the campaign district modal."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "game"
server = ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    errors = []
    for width,height in [(1366,768),(390,844)]:
        page = browser.new_page(viewport={"width":width,"height":height})
        page.set_default_timeout(5000)
        page.on("pageerror",lambda e:errors.append(str(e)))
        def route(req):
            if req.request.url.endswith('/js/main.js'):
                req.fulfill(content_type='text/javascript',body='// Test supplies a deterministic campaign')
            elif req.request.url.startswith(url):
                req.continue_()
            else:
                req.abort()
        page.route("**/*",route)
        page.goto(url)
        page.evaluate("""async ()=>{
          const {createGame,buildWorld,newArmy}=await import('/js/state.js');
          const {sites}=await import('/js/territory.js');
          const {makeG}=await import('/js/sim.js');
          const {UI}=await import('/js/ui.js');
          const W=buildWorld(await (await fetch('/data/world.json')).json());
          const S=createGame(W,'USA',678),G=makeG(W,S),p=994;
          const list=sites(G,p),goal=list.findIndex(s=>s.kind==='city');
          const group=['infantry','armor'].map(t=>{
            const a=newArmy(S,S.player,p,[t]);
            a.site=list.findIndex(s=>s.kind==='transport');
            return a;
          });
          S.boroughs??={};
          S.boroughs[p]={works:{}};
          const ui=Object.assign(Object.create(UI.prototype),{
            G,map:{siteList:()=>list},selected:()=>group,toast:()=>{},localCity:true
          });
          document.getElementById("loading").remove();
          window.block=()=>S.boroughs[p].works.city={type:'block',hp:4};
          window.priorities=()=>group.map(a=>a.priority?.order||null);
          const {deployment}=await import('/js/deployment.js');
          const {sectors}=await import('/js/strongpoints.js');
          window.openGroup=()=>{
            const panel=document.createElement('div');
            panel.innerHTML='<div class="townscene"></div><div class="builder"></div><div class="stock"></div>';
            const controls=deployment(ui,p,panel,[],[],()=>[0,0],{plots:[]});
            controls.act('groupOrders',sectors.indexOf('city'));
            for(const box of document.querySelectorAll('#groupRoster input')){
              box.checked=group.some(a=>a.id===+box.value);
            }
            document.querySelector('#groupRoster').onchange();
          };
          window.unblock=()=>S.boroughs[p].works={};
          window.openDistrict=()=>ui.siteOrders(p,goal);
          openGroup();
        }""")
        box=page.locator('#flankPlan')
        assert '+35%' in box.inner_text()
        assert box.locator('polyline').count()==2
        page.evaluate('block()')
        button=page.locator('#modal [data-m=flank]')
        button.click()
        assert '+20%' in box.inner_text() and 'No orders' in box.inner_text()
        assert page.evaluate('priorities()')==[None,None]
        assert button.inner_text().lower()=='confirm revised flank'
        assert page.locator('#modalCard').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
        page.click('#modal [data-m=cancel]')
        assert page.evaluate('priorities()')==[None,None]
        page.evaluate('unblock();openDistrict()')
        assert '+35%' in box.inner_text()
        page.evaluate('block()')
        button.click()
        assert '+20%' in box.inner_text() and 'No orders' in box.inner_text()
        assert page.evaluate('priorities()')==[None,None]
        button.click()
        assert page.evaluate('priorities()')==['flank','flank']
        assert not errors,errors
        print(width,'revised route confirmed safely')
        page.close()
server.shutdown()
