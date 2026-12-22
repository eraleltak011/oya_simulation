"""Verify first-time opening, skip, existing saves and wardrobe mode."""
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
with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 390, 'height': 820})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    url = f'http://127.0.0.1:{server.server_port}/'
    page.goto(url)
    enter(page)
    assert page.is_visible('#intro')
    assert page.inner_text('#intro-title') == '夕方のアパート'
    minute = page.evaluate('game.minute')
    page.wait_for_timeout(1500)
    assert page.evaluate('game.minute') == minute
    page.click('#intro-next')
    assert '環' in page.inner_text('#intro-body')
    page.wait_for_function("document.querySelector('.intro-art img').naturalWidth > 0 && document.querySelector('.intro-art img').src.endsWith('tamaki-first-meeting.webp')")
    assert page.locator('.intro-art').evaluate("el=>el.classList.contains('intro-cg')")
    page.click('#intro-next')
    assert '第一印象' in page.inner_text('#intro-label')
    page.click('#intro-next')
    assert '律' in page.inner_text('#intro-body')
    assert not page.locator('.intro-art').evaluate("el=>el.classList.contains('intro-cg')")
    for _ in range(3):
        page.click('#intro-next')
    assert not page.is_visible('#intro')
    assert page.evaluate("JSON.parse(localStorage.getItem(World.key)).minute") == minute
    page.reload()
    enter(page)
    assert not page.is_visible('#intro')
    page.evaluate('localStorage.clear()')
    page.reload()
    enter(page)
    page.click('#intro-skip')
    page.reload()
    enter(page)
    assert not page.is_visible('#intro')
    page.evaluate("localStorage.setItem(World.key,JSON.stringify({...World.initial(),day:5,minute:720}))")
    page.reload()
    enter(page)
    assert not page.is_visible('#intro')
    assert page.evaluate('game.day===5 && game.minute>=720')
    page.goto(url+'?debug=1')
    enter(page)
    assert not page.is_visible('#intro')
    page.click('#debug-open')
    assert page.is_visible('#debug')
    page.click('#debug-close')
    page.evaluate('localStorage.clear()')
    page.goto(url+'?mode=wardrobe')
    assert not page.is_visible('#intro')
    assert not errors, errors
    browser.close()
    server.shutdown()
