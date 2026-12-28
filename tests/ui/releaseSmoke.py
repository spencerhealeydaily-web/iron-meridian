"""Fresh guest release test. No sign-in, cloud save or external AI calls."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(__file__).parent/'out'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'))
    for width,height in [(1366,768),(1920,1080)]:
        page=browser.new_page(viewport=dict(width=width,height=height),ignore_https_errors=os.getenv('TEST_PROXY_TLS')=='1')
        page.set_default_timeout(90000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(sys.argv[1],wait_until='domcontentloaded')
        page.wait_for_selector('#captureMode')
        page.click('[data-c=USA]')
        page.click('[data-act=start]')
        page.wait_for_function('!!window.__im?.G?.S')
        page.evaluate("""async()=>{
          const {G,map,ui}=__im,{S,W}=G;
          S.paused=true;window.o=S.player;window.mex=W.cidx.MEX;
          window.p=W.provinces.find(q=>q.n==='Texas').id;
          window.dest=W.edges[p].find(e=>S.prov.o[e.to]===mex&&!e.sea).to;
          const {newArmy}=await import('./js/state.js');
          S.armies=S.armies.filter(a=>a.loc!==dest);
          window.a=newArmy(S,o,p,['infantry']);
          ui.openArmy(a);map.setFlat(true);map.focus(dest,3);
          window.draft=()=>{ui.openArmy(a);ui.onMapClick({prov:dest},{})};
          draft();
        }""")
        page.locator('[data-m=advance]').click()
        page.locator('[data-m=no]').click()
        assert page.evaluate('!__im.G.atWar(o,mex)&&!a.path.length&&!__im.G.S.assaults?.length')
        page.evaluate('draft()')
        page.locator('[data-m=advance]').click()
        page.locator('[data-m=ok]').click()
        assert page.evaluate('__im.G.atWar(o,mex)&&a.path.includes(dest)&&__im.G.S.assaults.length===1')
        page.evaluate("""async()=>{
          const {G,ui}=__im,{S,W}=G;
          const {tick}=await import('./js/sim.js');
          a.prog=W.edges[p].find(e=>e.to===dest).km-1;
          tick(G);
          if(a.loc!==dest||!S.fronts[dest])throw Error('gate not reached');
          ui.openTab('brief');
          await ui.hooks.save(true);
        }""")
        page.screenshot(path=out/f'war-brief-{width}.png')
        page.reload(wait_until='domcontentloaded')
        page.locator('.start [data-slot]').first.click()
        page.wait_for_function('!!window.__im?.G?.S?.assaults?.length')
        result=page.evaluate("""async()=>{
          const {G,ui}=__im,{S,W}=G;S.paused=true;
          const {tickFronts}=await import('./js/territory.js');
          const {armyDomain,transfer}=await import('./js/sim.js');
          const {activeAssaults,updateAssaults}=await import('./js/assault.js');
          const dest=S.assaults[0].dest;
          if(!S.fronts[dest])throw Error('front missing after reload');
          for(let k=0;k<360&&activeAssaults(S).length;k++){
            S.t++;tickFronts(G,armyDomain,transfer);updateAssaults(G);
          }
          updateAssaults(G);ui.openTab('brief');
          return [S.prov.o[dest]===S.player,S.assaults[0].result,S.missionReports?.filter(x=>x.objective.startsWith('Assault #')).length];
        }""")
        assert result==[True,'Province secured',1],result
        assert not errors,errors
        print(width,height,result,flush=True)
        page.context.close()
    browser.close()
