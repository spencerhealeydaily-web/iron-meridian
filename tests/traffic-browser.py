"""Run the standalone movement study against a local Chromium browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil

html=(Path(__file__).resolve().parents[1]/'docs/world-map/Traffic.html').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for w,h in [(1366,820),(390,844)]:
        page=browser.new_page(viewport={'width':w,'height':h})
        page.route('http://localhost/study',lambda r:r.fulfill(body=html,content_type='text/html'))
        page.set_default_timeout(3000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://localhost/study')
        page.click('#grid')
        page.select_option('#bridge','0')
        page.select_option('#order','divert')
        assert 'Move North-east' in page.inner_text('#forecast')
        page.click('#cancel')
        assert page.input_value('#bridge')=='1'
        page.select_option('#reserve','R')
        assert 'R · Move West' in page.inner_text('#forecast')
        page.click('#step')
        assert page.input_value('#reserve')==''
        page.click('#undo')
        assert 'Window 1 ' in page.text_content('#clock')
        page.click('#step')
        page.reload()
        assert 'Window 2 ' in page.text_content('#clock')
        page.click('#reset')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors, errors
        print(w,'preview, discard, slot reservation, step, undo and reload passed')
        page.close()
