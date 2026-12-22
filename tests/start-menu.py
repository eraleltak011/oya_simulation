"""Verify the title screen: first run, continue, start over, erase, and the debug buttons."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

SAVED = "localStorage.getItem(World.key) !== null"
RENT = "Object.keys(localStorage).filter(k => k.startsWith('evening-room.rent.v1.')).length"
root = Path(__file__).resolve().parents[1] / 'dist'
shots = Path(__file__).resolve().parents[1] / '.shots'
with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 390, 'height': 820})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    url = f'http://127.0.0.1:{server.server_port}/'

    # First run: only はじめから, and Esc cannot dismiss the screen.
    page.goto(url)
    assert page.is_visible('#start-menu') and not page.is_visible('#intro')
    assert page.is_visible('#start-new') and not page.is_visible('#start-continue') and not page.is_visible('#start-erase')
    assert 'ありません' in page.inner_text('#start-save')
    if shots.is_dir():
        page.screenshot(path=str(shots / 'start-first.png'))
    page.keyboard.press('Escape')
    assert page.is_visible('#start-menu')
    page.click('#start-new')
    assert not page.is_visible('#start-menu') and page.is_visible('#intro')
    page.click('#intro-skip')
    assert page.evaluate(SAVED)

    # With a save: つづきから keeps it.
    page.evaluate("for(const id of ['tamaki_sale_rumor','ritsu_sale_rumor'])game.relations.seen[id]={count:1,last:0};game.day=3;game.minute=600;localStorage.setItem('evening-room.rent.v1.1.201','{\"amount\":1}');saveWorld()")
    page.reload()
    assert page.is_visible('#start-continue') and page.is_visible('#start-erase')
    assert 'セーブ：' in page.inner_text('#start-save')
    if shots.is_dir():
        page.screenshot(path=str(shots / 'start-saved.png'))
    page.click('#start-continue')
    assert not page.is_visible('#start-menu') and not page.is_visible('#intro')
    assert page.evaluate("game.day") == 3

    # はじめから asks once, then wipes the save and the rent receipts and plays the opening.
    page.reload()
    page.click('#start-new')
    assert page.is_visible('#start-menu') and page.evaluate(SAVED)
    assert '消えて' in page.inner_text('#start-note')
    if shots.is_dir():
        page.screenshot(path=str(shots / 'start-confirm.png'))
    with page.expect_navigation():
        page.click('#start-new')
    page.wait_for_function("typeof game === 'object'")
    assert not page.is_visible('#start-menu') and page.is_visible('#intro')
    assert not page.evaluate(SAVED) and page.evaluate(RENT) == 0
    assert page.evaluate("game.day") == page.evaluate("World.initial().day")
    page.click('#intro-skip')

    # セーブデータを消す asks once, then returns to the title with nothing to continue.
    page.reload()
    page.click('#start-erase')
    assert page.evaluate(SAVED)
    with page.expect_navigation():
        page.click('#start-erase')
    page.wait_for_function("typeof game === 'object'")
    assert page.is_visible('#start-menu') and not page.is_visible('#start-continue')
    assert not page.evaluate(SAVED)

    # Debug screen: back to the title, and a confirmed fresh start.
    page.goto(url + '?debug=1')
    page.click('#start-new')
    page.click('#intro-skip')
    page.evaluate("game.day=5;saveWorld()")
    page.click('#debug-open')
    page.click('#debug-title')
    assert page.is_visible('#start-menu') and not page.is_visible('#debug')
    page.click('#start-continue')
    page.click('#debug-open')
    page.once('dialog', lambda d: d.dismiss())
    page.click('#debug-newgame')
    assert page.evaluate(SAVED) and page.evaluate("game.day") == 5
    page.once('dialog', lambda d: d.accept())
    with page.expect_navigation():
        page.click('#debug-newgame')
    page.wait_for_function("typeof game === 'object'")
    assert page.is_visible('#intro') and not page.evaluate(SAVED)
    assert page.evaluate("localStorage.getItem('evening-room.debug')") == '1'

    # The standalone wardrobe has no title screen.
    page.goto(url + '?mode=wardrobe')
    assert page.locator('#start-menu').count() == 0
    assert not errors, errors
    browser.close()
print('start menu ok')
