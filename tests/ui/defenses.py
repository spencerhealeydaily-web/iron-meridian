"""Prepare a garrison, intercept a real invasion and send an assault through the gate."""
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
    page.wait_for_selector('.townscene .position')
    js("""async()=>{
      const {G,ui}=__im,{S,W}=G;
      const {newArmy}=await import('./js/state.js');
      const {tickFronts}=await import('./js/territory.js');
      const {armyDomain,transfer,declareWar,moveArmy,tick}=await import('./js/sim.js');
      S.armies=[];
      window.garrison=newArmy(S,S.player,p,['infantry','infantry']);
      window.reserve=newArmy(S,S.player,p,['engineer']);
      window.step=()=>tickFronts(G,armyDomain,transfer);
      window.invade=()=>{
        const from=W.edges[p].find(e=>W.provinces[e.to].c==='MEX'&&!e.sea).to;
        declareWar(G,W.cidx.MEX,S.player,'test');
        const a=newArmy(S,W.cidx.MEX,from,['infantry','infantry']);
        if(!moveArmy(G,a,p).ok)throw Error('no path');
        a.priority={p,i:0};a.prog=W.edges[from].find(e=>e.to===p).km-.001;
        tick(G);ui.refresh(); return [a.site,S.fronts[p].sites[a.site].contested];
      };
    }""")
    page.wait_for_selector('.threeCity')
    page.wait_for_function('document.querySelector(".builder select")?.options[0]?.value===String(garrison.id)')
    page.click("[data-action=groupOrders]")
    page.locator("#groupRoster input").last.check()
    assert page.locator("#flankPlan").inner_text()
    page.click("[data-m=reserve]")
    assert js("garrison.priority.order==='reserve' && reserve.priority.order==='reserve'")
    page.click("[data-action=auto]")
    def prepare(slot,kind):
        page.click(f'.tactical [data-plot="{slot}"]')
        page.click('[data-action=works]')
        page.click(f'[data-work="{kind}"]')
    page.click('.tactical [data-plot="12"]')
    assert page.locator('.tactical [data-plot="12"]').get_attribute('data-reachable')=='reachable'
    assert 'Reachable in' in page.locator('.tactical [data-plot="12"]').get_attribute('aria-label')
    assert js('!garrison.priority && !garrison.march')
    prepare(12,'bunker')
    prepare(12,'reinforce')
    assert js('__im.G.S.boroughs[p].works.transport.hp===18')
    assert page.locator('.tactical [data-plot] span:visible').count()==0
    page.click('[data-action=post]')
    assert js('garrison.priority.i===1')
    page.select_option('.tactical select[aria-label="Local army"]',str(js('reserve.id')))
    prepare(1,'trap')
    page.click('[data-action=post]')
    prepare(2,'block')
    assert js("""async()=>{const {network,closedStreetLinks}=await import('./js/streets.js');const {aerialPlan,terrainType}=await import('./js/aerialPlans.js');const {G}=__im;return closedStreetLinks(network(aerialPlan(terrainType(G.W.provinces[p]))),G.S.boroughs[p].works).size===1;}""")
    js('for(let i=0;i<15;i++) step()')
    page.wait_for_timeout(700)
    assert js('garrison.site===1 && reserve.site===reserve.priority.i')
    assert 'Garrison 2/6 units' in page.locator('.tactical [data-plot="12"]').get_attribute('aria-label')
    page.screenshot(path=out/'defense-plan.png')
    assert js('invade()')==[1,True]
    page.wait_for_timeout(700)
    assert page.locator('[data-plot="12"].clash').count()
    js("""async()=>{const {recoveryTick}=await import('./js/recovery.js');const {G,ui}=__im;G.S.t++;recoveryTick(G);ui.refresh();}""")
    page.wait_for_selector('[data-plot="12"] .damage-sign')
    js("""async()=>{const {G,ui}=__im,{S}=G;const {newArmy}=await import('./js/state.js');
      const extras=[newArmy(S,S.player,p,Array(8).fill('infantry')),newArmy(S,S.player,p,Array(8).fill('infantry'))];
      for(const a of extras)a.site=1;window.extras=extras;ui.refresh();
    }""")
    page.wait_for_function("document.querySelector('.tactical [data-plot=\"12\"]').ariaLabel.includes('Crowded')")
    js('const S=__im.G.S;S.armies=S.armies.filter(a=>!extras.includes(a));__im.ui.refresh()')
    assert not page.is_visible('[data-action=works]')
    page.screenshot(path=out/'gate-battle.png')
    page.set_viewport_size(dict(width=390,height=844))
    page.wait_for_timeout(600)
    page.screenshot(path=out/'gate-phone.png')
    page.tap('.borough [data-action=back]')
    js('__im.ui.openLocalCity(p)')
    page.wait_for_selector('.borough.tactical')
    page.tap('.borough [data-action=back]')
    js("""async () => {
      const {G,ui}=__im,{S,W}=G;
      const {newArmy}=await import('./js/state.js');
      const {moveArmy,tick}=await import('./js/sim.js');
      window.target=W.edges[p].find(e=>W.provinces[e.to].c==='MEX'&&!e.sea).to;
      window.column=newArmy(S,S.player,p,['armor','infantry']);
      if(!moveArmy(G,column,target).ok)throw Error('no route');
      column.prog=W.edges[p].find(e=>e.to===target).km-.001;
      tick(G);ui.refresh();ui.openLocalCity(target);
    }""")
    page.wait_for_selector('.borough.tactical')
    page.tap('.tactical [data-plot="0"]')
    page.tap('[data-action=post]')
    assert js('column.site===1 && column.priority.i===0 && !column.march')
    assert 'Securing gate' in page.inner_text('.tactical .orders')
    assert page.locator('.tactical [data-plot="0"]').get_attribute('data-reachable')=='queued'
    js('for(let i=0;i<30&&!column.march;i++) step()')
    page.wait_for_timeout(700)
    assert js('column.march?.to===0 && __im.G.S.fronts[target].sites[1].owner===column.o')
    page.screenshot(path=out/'assault.png')
    page.tap('[data-action=auto]')
    assert js('!column.priority')
    js("""async()=>{const {G,ui,map}=__im;const {inSight}=await import('./js/spy.js');const {S,W}=G;
      const remote=W.provinces.find(q=>S.prov.o[q.id]!==S.player&&!inSight(G,S.player,q.id)).id;
      const sites=map.siteList(remote);S.damage??={};S.damage[remote]={structures:{[sites[0].kind]:88}};
      ui.siteOrders(remote,0);window.remote=remote;
    }""")
    assert 'Current service status unavailable without observation' in page.inner_text('.service-card')
    assert '88%' not in page.inner_text('.service-card')
    page.click('[data-m=no]')
    js('delete __im.G.S.damage[remote]')
    assert not errors,errors
    print('Deployment, three defenses, gate interception and battle re-entry OK')
    browser.close()
