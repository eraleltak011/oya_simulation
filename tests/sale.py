"""Browser checks for the weekly repayment day and the ends of the story."""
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
    if page.locator('#intro').count() and page.is_visible('#intro'):
        page.click('#intro-skip')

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
    enter(page)
    page.wait_for_function("images.hall && images.street")
    # The plan for the day and the bank both say when the week is reckoned.
    page.click('#agenda')
    assert '次の返済日' in page.inner_text('#details') and '催促 0／3' in page.inner_text('#details')
    page.click('#life-close')
    page.click('#bank')
    assert '今週の返済 0円／25,000円' in page.inner_text('#details')
    assert '25,000円 返済する' in page.inner_text('#options')
    page.click('#life-close')
    # Sunday night, nothing paid: Monday morning brings a warning.
    page.evaluate("game.day=6;game.minute=1230;syncWorld();advanceTime(1440-game.minute)")
    page.wait_for_function("game.day===7")
    assert '催促 1／3' in page.inner_text('#notice')
    assert page.evaluate("game.sale.strikes") == 1
    # The third warning sells the building; the end is shown once and play can go on.
    page.evaluate("game.sale.strikes=2;game.day=13;game.minute=1230;syncWorld();advanceTime(1440-game.minute)")
    page.wait_for_function("document.querySelector('#life-dialog').open")
    assert page.inner_text('#life-title') == '結末　売却'
    page.click('text=このまま暮らしを続ける')
    page.wait_for_timeout(200)
    assert not page.evaluate("document.querySelector('#life-dialog').open")
    assert page.evaluate("game.sale.ending") == 'sold'
    # It is kept in the save.
    page.reload()
    enter(page)
    assert page.evaluate("game.sale.ending") == 'sold'
    assert not errors, errors
    browser.close()
print('sale ok')
