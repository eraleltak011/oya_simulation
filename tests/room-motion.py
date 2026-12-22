"""Browser integration for room animation assets and interaction."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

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
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    if page.is_visible('#intro'):
        page.click('#intro-skip')
    page.wait_for_function("teaMotion && bedMotion")
    page.evaluate("game.minute=1091;syncWorld();Object.assign(p,{x:161,y:205});interact()")
    page.click('#next202')
    page.click('#enter202')
    page.wait_for_function("room==='room' && teaRoom")
    assert page.evaluate("!!teaMotion['tamaki-sip'] && !!teaMotion['tamaki-cross']")
    page.evaluate("goTo('hall');game.minute=1211;syncWorld();Object.assign(p,{x:333,y:205});interact()")
    page.click('#next202')
    page.click('#enter202')
    page.wait_for_function("room==='ritsu' && bedRoom")
    page.evaluate("Object.assign(p,{x:350,y:150});interact()")
    assert page.evaluate("currentRecord()!==null && !seated")
    assert page.evaluate("currentRecord().frame===0")
    page.evaluate("recordStart-=3000")
    page.wait_for_function("recordStart===null")
    assert '選んでいる' not in page.inner_text('#notice')
    page.keyboard.down('e')
    start = page.evaluate("recordStart")
    page.keyboard.down('e')
    page.keyboard.up('e')
    assert start is not None and page.evaluate("recordStart") == start
    page.evaluate("Object.assign(p,{x:130,y:210});interact()")
    assert page.evaluate("seated && recordStart===null")
    assert '選んでいる' not in page.inner_text('#notice')
    page.click('#close202')
    assert not errors, errors
    browser.close()
    server.shutdown()
