"""Browser checks for the second town: switching, walking into shops, working at the counter."""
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
    page.wait_for_function("images.street && images.hall && images.cafe && images.shop")
    assert page.evaluate("Street.name") == 'town'
    page.goto(url)
    enter(page)
    page.wait_for_function("images.street && images.hall && images.cafe && images.shop")
    assert page.evaluate("Street.name") == 'town'
    # Out of the apartment, to the cafe door, and in.
    page.evaluate("game.minute=720;syncWorld();goTo('hall');p.x=40;p.y=280")
    page.wait_for_function("spot()?.[0]==='stairs'")
    page.click('#act')
    assert page.evaluate("room==='street' && Street.walkable(p.x,p.y) && spot()?.[0]==='home'")
    page.evaluate("goTo('street',Street.meet.tamaki,'up')")
    page.wait_for_function("spot()?.[0]==='enter-cafe'")
    page.wait_for_function("document.querySelector('#act').textContent==='喫茶店に入る'")
    page.click('#act')
    assert page.evaluate("room") == 'cafe'
    assert page.inner_text('#place') == '喫茶店'
    assert page.evaluate("occupied(p.x,p.y)") is False
    assert page.evaluate("occupied(300,330)") is True  # behind the counter
    # The counter is where the job is.
    page.evaluate("p.x=386;p.y=420")
    page.wait_for_function("spot()?.[0]==='cafe'")
    page.click('#act')
    assert 'バイト' in page.inner_text('#life-title')
    page.click('#life-close')
    # Back out to the same door; the other shop opens too.
    page.evaluate("p.x=388;p.y=744")
    page.wait_for_function("spot()?.[0]==='out-cafe'")
    page.click('#act')
    assert page.evaluate("room==='street' && Math.round(p.x)===Street.doors.cafe[0]")
    page.evaluate("goTo('street',Street.doors.shop,'up')")
    page.wait_for_function("spot()?.[0]==='enter-shop'")
    page.click('#act')
    assert page.evaluate("room") == 'shop'
    # The map menu lists this town's places, and the debug screen switches back.
    page.evaluate("goTo('street')")
    page.click('#atlas')
    assert 'DINER' in page.inner_text('#options')
    assert 'town.webp' in page.get_attribute('#town-map', 'src')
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
