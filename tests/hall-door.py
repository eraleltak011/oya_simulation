"""Walk up to the doors and verify their prompts at home, away and asleep."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

def enter(page):
    """Leave the title screen: continue a save, or start a new game."""
    if page.locator('#start-menu').count() and page.is_visible('#start-menu'):
        page.click('#start-continue' if page.is_visible('#start-continue') else '#start-new')

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

root = Path(__file__).resolve().parents[1] / 'dist'
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':390,'height':820})
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    enter(page)
    page.click('#intro-skip')
    page.wait_for_function('images.hall')
    controls_top = page.locator('.pad').bounding_box()['y']
    # Get to the 201 mat by normal held direction buttons.
    page.evaluate("game.minute=1230;syncWorld()")
    page.keyboard.down('ArrowRight')
    page.wait_for_function('p.x>=155')
    page.keyboard.up('ArrowRight')
    page.keyboard.down('ArrowUp')
    page.wait_for_function("spot()?.[0]==='knock201'")
    page.keyboard.up('ArrowUp')
    page.wait_for_function("document.querySelector('#door-title').textContent.includes('201')")
    assert page.inner_text('#door-state')=='在宅中'
    assert abs(page.locator('.pad').bounding_box()['y']-controls_top) < 1
    assert page.evaluate('p.y > 220')
    page.click('#act')
    assert page.is_visible('#call202')
    assert page.evaluate("p.dir==='up'")
    page.click('#close202')
    page.evaluate("game.minute=12*60;syncWorld()")
    page.wait_for_function("document.querySelector('#door-state').textContent==='外出中'")
    assert '今日の夜' in page.inner_text('#door-detail')
    page.click('#act')
    assert '留守' in page.inner_text('#notice')
    page.evaluate("document.querySelector('#notice').textContent='';Object.assign(p,{x:333,y:235});game.minute=1050;syncWorld()")
    page.wait_for_function("document.querySelector('#door-title').textContent.includes('202')")
    assert '留守' not in page.inner_text('#notice')
    page.focus('#travel')
    page.keyboard.press('e')
    assert '留守' in page.inner_text('#notice')
    page.evaluate("document.querySelector('#notice').textContent='保存しました'")
    assert page.inner_text('#door-state')=='外出中'
    assert '今日の夜' in page.inner_text('#door-detail')
    page.evaluate("p.x=240;p.y=260")
    page.wait_for_function("document.querySelector('#door-info').hidden")
    assert page.inner_text('#notice')=='保存しました'
    assert page.evaluate('document.documentElement.scrollWidth')==390
    page.set_viewport_size({'width':320,'height':568})
    page.evaluate("Object.assign(p,{x:161,y:235});game.minute=1230;syncWorld()")
    page.wait_for_function("document.querySelector('#door-title').textContent.includes('201')")
    assert page.evaluate('document.documentElement.scrollWidth')==320
    assert page.is_visible('#act')
    assert not errors, errors
    browser.close()
    server.shutdown()
