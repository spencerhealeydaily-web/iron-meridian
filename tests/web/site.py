# Website mode end to end. Needs the local site running (see DEPLOY.md, "Test it on your machine"):
#   wrangler pages dev game --d1 DB=war-local --port 8788   with .dev.vars pointing ANTHROPIC_URL at a mock.
# tests/web/mock_claude.py stands in for Anthropic (ANTHROPIC_URL=http://127.0.0.1:8799/v1/messages, key test-key).
# Registers through the sign-in box, plays and saves the USA, then signs in from a fresh browser
# (no local storage) and checks the world came back from the cloud. Also checks Claude via /api.
import os, asyncio, random, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8788/?api'
async def main():
    name = 'tester%d' % random.randint(10000, 99999); pw = 'correct horse'
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.getenv('CHROME')); ok = True
        async def fresh():
            ctx = await b.new_context(viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page()
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE); await pg.wait_for_selector('[data-act=start]', timeout=60000); return pg, errs
        def check(label, cond, got=''):
            nonlocal ok; ok = ok and bool(cond); print(('OK  ' if cond else 'FAIL'), label, got)
        pg, errs = await fresh()
        check('guest button', 'Sign in' in await pg.inner_text('#acct'))
        await pg.click('#acct'); await pg.fill('#acctBox input[name=name]', name); await pg.fill('#acctBox input[name=password]', 'short')
        await pg.click('#acctBox button[value=register]'); await pg.wait_for_timeout(300)
        check('short password refused by the browser form', await pg.locator('#acctBox').count() == 1)
        await pg.fill('#acctBox input[name=password]', pw)
        async with pg.expect_navigation(): await pg.click('#acctBox button[value=register]')
        await pg.wait_for_selector('[data-act=start]', timeout=60000)
        check('signed in', name in await pg.inner_text('#acct'), await pg.inner_text('#acct'))
        await pg.click('[data-c=USA]'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(1500)
        snapshot = '''() => {
          const {S,W}=window.__im.G,p=W.provinces.find(q=>q.n==='Texas').id;
          S.paused=true;
          return [S.nations[S.player].money,S.nations[S.player].steel,S.prov.q[p],
            S.armies.filter(a=>a.loc===p&&a.priority?.p===p).map(a=>[a.id,a.site,a.priority,a.march])];
        }'''
        await pg.evaluate('''async()=>{
          const {S,W}=window.__im.G,p=W.provinces.find(q=>q.n==='Texas').id,o=S.player;
          S.paused=true;
          const {setB,newArmy}=await import('./js/state.js');
          const {build}=await import('./js/sim.js');
          const {sites}=await import('./js/territory.js');
          S.nations[o].money=S.nations[o].steel=1000;
          setB(S,p,'hospital',1);
          const res=build(window.__im.G,o,p,'hospital');
          if(!res.ok)throw Error(res.msg);
          S.prov.q[p].at(-1).left-=3;
          const list=sites(window.__im.G,p),i=list.findIndex(s=>s.kind==='city');
          for(const kind of ['hospital','transport']){
            const a=newArmy(S,o,p,['infantry']);a.site=list.findIndex(s=>s.kind===kind);
            if(a.site<0||i<0)throw Error('missing objective');
            a.priority={p,i};a.march={to:i,progress:.25,step:.1};
          }
        }''')
        before=await pg.evaluate(snapshot)
        await pg.evaluate("() => window.__im.ui.hooks.save(true)"); await pg.wait_for_timeout(1500)
        reply = await pg.evaluate("async () => (await window.claude.use('sample')).json('say hi')")
        check('Claude through the server', isinstance(reply, (dict, list)) and reply, reply)  # the local mock answers {reply: 'mock says hi'}
        check('no page errors', not errs, errs)
        # a different browser: sign in, the world is listed from the cloud
        pg2, errs2 = await fresh()
        check('fresh browser has no local worlds', await pg2.evaluate("() => !localStorage.getItem('im-save')"))
        await pg2.click('#acct'); await pg2.fill('#acctBox input[name=name]', name.upper()); await pg2.fill('#acctBox input[name=password]', 'wrong password')
        await pg2.click('#acctBox button[value=login]'); await pg2.wait_for_timeout(800)
        check('wrong password refused', 'Wrong' in await pg2.inner_text('#acctBox .err'))
        await pg2.fill('#acctBox input[name=password]', pw)
        async with pg2.expect_navigation(): await pg2.click('#acctBox button[value=login]')
        await pg2.wait_for_selector('[data-act=start]', timeout=60000); await pg2.wait_for_timeout(500)
        listed = await pg2.evaluate("() => [...document.querySelectorAll('.start .slot')].map(s => s.innerText.split('\\n').join(' | '))")
        check('world listed from the cloud', any('United States' in s for s in listed), listed)
        await pg2.click('.start [data-slot]'); await pg2.wait_for_timeout(2000)
        who = await pg2.evaluate("() => window.__im.G?.W.codes[window.__im.G.S.player]")
        check('world loads from the cloud', who == 'USA', who)
        after=await pg2.evaluate(snapshot)
        check('two approaches, march progress, construction and single payment',before==after,(before,after) if before!=after else '')
        await pg2.screenshot(path='/tmp/site_cloud.png')
        pg2.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        async with pg2.expect_navigation(): await pg2.click('#acct')
        await pg2.wait_for_selector('#acct'); check('signed out', 'Sign in' in await pg2.inner_text('#acct'))
        check('no page errors (2)', not errs2, errs2)
        await b.close(); print('ALL OK' if ok else 'FAILURES'); sys.exit(0 if ok else 1)
asyncio.run(main())
