"""Verify the four periods: the clock stands still, talks spend a period on leaving, residents walk through the hall."""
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
    page.click('#start-new')
    page.click('#intro-skip')
    page.wait_for_function('images.hall && images.street && teaKit && bedKit')
    slot = lambda: page.evaluate("game.day+' '+World.slot(game).id")

    def finish_talk():
        for _ in range(10):
            if not page.evaluate('call202.open'):
                return
            page.click('#next202' if page.is_visible('#next202') else '#close202')
        raise AssertionError('conversation did not end')

    # Walking around costs nothing.
    assert '朝' in page.inner_text('#time')
    page.wait_for_timeout(2500)
    assert page.evaluate('game.minute') == 475

    # A greeting at the door is free. Tea raises closeness and spends the morning, once he leaves.
    page.evaluate("Object.assign(p,{x:161,y:205});interact()")
    page.click('#next202')
    page.click('#enter202')
    page.wait_for_function("room==='room'")
    assert slot() == '0 morning'
    page.evaluate("p.x=252;p.y=282;interact()")
    finish_talk()
    assert page.evaluate('game.bonds.tamaki.points') == 1
    assert slot() == '0 morning' and page.evaluate('seated')
    assert '昼になります' in page.inner_text('#notice')
    # More small talk the same morning does not owe anything extra.
    page.evaluate("interact()")
    finish_talk()
    page.evaluate("goTo('hall')")
    assert slot() == '0 day' and '昼' in page.inner_text('#time')

    # As midday begins she walks out through the hall, then is gone until the evening.
    assert page.evaluate("schedule.tamaki.room==='hall' && schedule.tamaki.passing")
    page.wait_for_function("schedule.tamaki.room===null", timeout=9000)
    assert page.evaluate("schedule.ritsu.room") == 'street'
    assert page.evaluate("World.dayPlan(game,'tamaki').map(x=>x.label).join()") == '在宅,勤務中,喫茶店前,在宅'

    # The agenda moves one period at a time; the shop takes a whole period.
    page.click('#agenda')
    assert '夕方まで待つ' in page.inner_text('#options')
    page.keyboard.press('Escape')
    page.evaluate("showJob(World.jobs.mart)")
    page.click('#options button')
    finish_talk()
    assert slot() == '0 evening'
    assert page.evaluate("game.bonds.ritsu.points") == 1

    # At night a talk ends the day when he leaves the room.
    page.click('#agenda')
    page.click('#options button')
    assert slot() == '0 night'
    page.click('#agenda')
    assert page.locator('#options button').first.is_disabled()
    page.keyboard.press('Escape')
    page.wait_for_function("schedule.ritsu.room==='ritsu'", timeout=9000)
    page.evaluate("game.bonds.ritsu.last=-1;Object.assign(p,{x:333,y:205});interact()")
    page.click('#next202')
    page.click('#enter202')
    page.wait_for_function("room==='ritsu'")
    page.evaluate("p.x=130;p.y=210;interact()")
    finish_talk()
    assert slot() == '0 night'
    # Sleeping instead of walking out settles the same night once, not twice.
    page.click('#agenda')
    page.click('#options button >> nth=1')
    assert slot() == '1 morning'
    assert page.evaluate("JSON.parse(localStorage.getItem(World.key)).day") == 1
    assert not errors, errors
    browser.close()
print('periods ok')
