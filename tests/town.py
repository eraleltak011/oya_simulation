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
    # Asking once for the first town switches this device, and the choice is kept without the parameter.
    page.goto(url + '?map=classic')
    enter(page)
    if page.locator('#intro').count() and page.is_visible('#intro'):
        page.click('#intro-skip')
    assert page.evaluate("Street.name") == 'classic'
    page.goto(url)
    enter(page)
    assert page.evaluate("Street.name") == 'classic'
    # Asking for the new town undoes it; a device that never chose gets the new town too.
    page.goto(url + '?map=town')
    enter(page)
    page.wait_for_function("images.street && images.hall && images.izakaya")
    assert page.evaluate("Street.name") == 'town'
    page.evaluate("localStorage.removeItem('evening-room.map')")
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
    page.evaluate("p.x=420;p.y=640")
    page.wait_for_function("!spot()")
    page.wait_for_function("document.body.innerText.includes('左奥がカウンター')")
    assert '201号室' not in page.inner_text('#hint')
    page.evaluate("p.x=390;p.y=716")
    assert page.evaluate("occupied(p.x,p.y)") is False
    assert page.evaluate("occupied(200,350)") is True  # behind the counter
    # By day nobody is seated; in the evening Tamaki sits on the tatami and can be joined.
    page.evaluate("game.minute=780;syncWorld();p.x=470;p.y=520")
    assert page.evaluate("Guests.here().length") == 0 and page.evaluate("spot()") is None
    page.evaluate("game.minute=1050;syncWorld()")
    page.wait_for_function("spot()?.[0]==='guest'")
    assert page.inner_text('#act') == '環と飲む'
    page.evaluate("game.minute=780;syncWorld()")
    # The counter is closed by day; in the evening Tamaki is there, and the drink uses the period.
    page.evaluate("p.x=220;p.y=515")
    page.wait_for_function("spot()?.[0]==='counter'")
    page.click('#act')
    assert page.evaluate("call202.open") is False
    page.evaluate("game.minute=1050;game.day=3;syncWorld()")
    page.click('#act')
    page.wait_for_function("call202.open")
    assert page.evaluate("conversation.event.def.id") == 'tamaki_izakaya'
    page.click('#next202')
    page.wait_for_function("document.querySelector('#illustration').src.includes('tamaki-izakaya-table')")
    for _ in range(30):
        step = page.evaluate("""(()=>{const c=talkChoices.querySelector('button');
          if(!talkChoices.hidden&&c){c.click();return 'choice';}
          if(!next202.hidden){next202.click();return 'next';}return 'end';})()""")
        if step == 'end':
            break
    assert page.evaluate("game.relations.seen.tamaki_izakaya.count") == 1
    assert page.evaluate("game.duel.reason") == 85
    page.evaluate("call202.open&&call202.close()")
    assert 'ここを離れると' in page.inner_text('#notice')
    page.evaluate("p.x=390;p.y=716")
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
