"""Browser checks for the second town: switching, walking into the pub, working at the store, a picture for each light."""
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
    # Without a choice the first town is used.
    page.goto(url)
    enter(page)
    if page.locator('#intro').count() and page.is_visible('#intro'):
        page.click('#intro-skip')
    assert page.evaluate("Street.name") == 'classic'
    # Asking once switches this device, and the choice is kept without the parameter.
    page.goto(url + '?map=town')
    enter(page)
    page.wait_for_function("images.street && images.hall && images.izakaya")
    assert page.evaluate("Street.name") == 'town'
    page.goto(url)
    enter(page)
    page.wait_for_function("images.street && images.hall && images.izakaya")
    assert page.evaluate("Street.name") == 'town'
    # Out of the apartment, to the cafe door, and in.
    page.evaluate("game.minute=720;syncWorld();goTo('hall');p.x=40;p.y=280")
    page.wait_for_function("spot()?.[0]==='stairs'")
    page.click('#act')
    assert page.evaluate("room==='street' && Street.walkable(p.x,p.y) && spot()?.[0]==='home'")
    page.evaluate("goTo('street',Street.doors.izakaya,'up')")
    page.wait_for_function("spot()?.[0]==='enter-izakaya'")
    page.wait_for_function("document.querySelector('#act').textContent==='居酒屋に入る'")
    page.click('#act')
    assert page.evaluate("room") == 'izakaya'
    assert page.inner_text('#place') == '居酒屋'
    assert page.evaluate("occupied(p.x,p.y)") is False
    assert page.evaluate("occupied(200,350)") is True  # behind the counter
    # Back out to the same door.
    page.wait_for_function("spot()?.[0]==='out-izakaya'")
    page.click('#act')
    assert page.evaluate("room==='street' && Math.round(p.x)===Street.doors.izakaya[0]")
    # The convenience store is where the job is, and each light has its own picture.
    page.evaluate("goTo('street',Street.meet.ritsu,'up')")
    page.wait_for_function("spot()?.[0]==='mart'")
    page.click('#act')
    assert 'バイト' in page.inner_text('#life-title')
    page.click('#life-close')
    seen = set()
    for minute in (720, 1050, 1230):
        page.evaluate(f"game.minute={minute};syncWorld()")
        page.wait_for_function("images.street && images.street.src")
        seen.add(page.evaluate("images.street.src"))
    assert len(seen) == 3
    # The map menu lists this town's places, and the debug screen switches back.
    page.evaluate("goTo('street')")
    page.click('#atlas')
    assert '居酒屋' in page.inner_text('#options')
    assert 'yunagi-sunset.webp' in page.get_attribute('#town-map', 'src')
    page.click('#life-close')
    page.goto(url + '?debug=1')
    enter(page)
    page.click('#debug-open')
    assert '新しい街を使用中' in page.inner_text('#debug-map')
    page.click('#debug-map')
    page.wait_for_load_state()
    enter(page)
    page.wait_for_function("typeof Street==='object'")
    assert page.evaluate("Street.name") == 'classic'
    assert not errors, errors
    browser.close()
