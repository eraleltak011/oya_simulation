"""Browser checks for the everyday story choices and save/reload."""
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
    if page.locator('#intro').count() and page.is_visible('#intro'):
        page.click('#intro-skip')
    page.wait_for_function("teaKit && images.room")
    page.evaluate("for(const id of ['tamaki_sale_rumor','ritsu_sale_rumor'])game.relations.seen[id]={count:1,last:0};game.day=1;game.minute=1230;syncWorld();goTo('room',[200,300]);setSeated(true);talkResident('tamaki',false)")
    assert page.evaluate("conversation.kind==='hello'")
    for _ in range(4):
        page.click('#next202')
    page.evaluate("talkResident('tamaki',false)")
    assert page.evaluate("conversation.event.def.id==='tamaki_window_postcard'")
    assert '絵葉書' in page.inner_text('#talk-kicker')
    for _ in range(3):
        page.click('#next202')
    assert page.is_visible('#talk-choices')
    page.locator('#talk-choices button').nth(1).click()
    while page.is_visible('#call202'):
        page.click('#next202')
    assert page.evaluate("game.relations.seen.tamaki_window_postcard.count===1")
    page.reload()
    enter(page)
    assert page.evaluate("game.relations.seen.tamaki_window_postcard.count===1")
    page.evaluate("game.day=2;game.minute=1230;syncWorld();talkResident('tamaki',false)")
    assert page.evaluate("conversation.event.def.id==='tamaki_postcard_followup'")
    page.click('#close202')
    page.goto(url+'?debug=1')
    enter(page)
    page.click('#debug-open')
    rows = page.locator('#debug-events li')
    assert rows.filter(has_text='tamaki_window_postcard').count() == 1
    assert rows.filter(has_text='ritsu_record_bag').count() == 1
    rows.filter(has_text='tamaki_window_postcard').get_by_text('台本').click()
    assert 'モデルになってくれる' in page.inner_text('#debug-script')
    assert not errors, errors
    browser.close()
    server.shutdown()
