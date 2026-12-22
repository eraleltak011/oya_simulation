"""Browser checks for the trial tug-of-war: her advances at night, pressing her in the evening."""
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
    # Every one-time story scene is marked seen, so the trial scenes are what plays.
    page.evaluate("for(const d of relationshipEvents)if(!d.repeatable)game.relations.seen[d.id]={count:1,last:0}")
    page.evaluate("game.day=5;game.minute=1230;Duel.of(game,'tamaki');game.duel.reason=35;syncWorld();goTo('room',[200,300]);setSeated(true);talkResident('tamaki',false)")
    while page.evaluate("!conversation.event"):
        while page.is_visible('#call202'):
            page.click('#next202' if page.is_visible('#next202') else '#close202')
        page.evaluate("talkResident('tamaki',false)")
    assert page.evaluate("conversation.event.def.id==='tamaki_duel_attack'")
    assert page.inner_text('#talk-kicker') == '誘惑'
    assert '理性 35' in page.inner_text('#duel-bar')
    assert not page.is_visible('#close202')  # no walking out halfway
    page.click('#next202')  # the line that leads up to her first move
    assert 'tamaki-towel-door' in page.get_attribute('#illustration', 'src')
    labels = page.locator('#talk-choices button').all_inner_texts()
    assert labels == ['耐える（理性 −20）', 'かわして帰る（理性が足りない）', '誘いに乗る'], labels
    page.locator('#talk-choices button').nth(0).click()
    assert page.locator('#talk-choices button').nth(1).is_disabled()
    assert '理性 15' in page.inner_text('#duel-bar')
    page.locator('#talk-choices button').nth(0).click()
    assert '何も考えられない' in page.inner_text('#ritsu-line')
    assert '押し切られた。環に「家賃の猶予」を渡した。貸し ＋1' in page.inner_text('#notice')
    while page.is_visible('#call202'):
        page.click('#next202')
    assert page.evaluate("JSON.stringify([game.duel.reason,game.duel.people.tamaki.credit,game.duel.people.tamaki.pace])") == '[100,1,1]'
    assert page.evaluate("document.querySelector('#reason').value") == 100
    # The same night she does not start again; the numbers survive a reload.
    page.evaluate("talkResident('tamaki',false)")
    assert page.evaluate("conversation.event?.def.id!=='tamaki_duel_attack'")
    page.click('#close202')
    page.reload()
    enter(page)
    assert page.evaluate("game.duel.people.tamaki.seen.join()") == 'tamaki_attack_1'
    # Next evening he holds a credit: one push is not enough, and she says so.
    page.evaluate("game.day=6;game.minute=1050;syncWorld();goTo('room',[200,300]);setSeated(true);talkResident('tamaki',false)")
    while page.evaluate("!conversation.event"):
        while page.is_visible('#call202'):
            page.click('#next202' if page.is_visible('#next202') else '#close202')
        page.evaluate("talkResident('tamaki',false)")
    assert page.evaluate("conversation.event.def.id==='tamaki_duel_press'")
    page.locator('#talk-choices button').nth(0).click()
    assert '余裕 60' in page.inner_text('#duel-bar') and '貸し 0' in page.inner_text('#duel-bar')
    while page.is_visible('#call202'):
        page.click('#next202')
    assert page.evaluate("game.duel.people.tamaki.obey") == 0
    # The debug screen lists every cut and can set the numbers.
    page.goto(url+'?debug=1')
    enter(page)
    page.click('#debug-open')
    assert page.locator('#debug-slots li').count() == 13
    assert page.locator('#debug-slots li').filter(has_text='回収済み').count() == 1
    page.get_by_text('貸し＋1').click()
    assert '貸し 1' in page.inner_text('#debug-duel')
    assert not errors, errors
    browser.close()
