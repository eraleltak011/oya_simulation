"""Browser checks for the phone controls: full-screen map, thumb stick, tap to walk, and the old layout untouched."""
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
    url = f'http://127.0.0.1:{server.server_port}/'
    errors = []

    # A mouse-and-keyboard screen keeps the old layout.
    page = browser.new_page(viewport={'width': 390, 'height': 820})
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    enter(page)
    assert page.evaluate("Touch.on") is False
    assert page.evaluate("VH") == 344
    assert page.is_visible('.pad')
    # Even there, a long press on a walking button selects nothing.
    assert page.evaluate("getComputedStyle(document.querySelector('.pad button')).userSelect") == 'none'
    page.close()

    # A phone gets the map across the whole screen.
    context = browser.new_context(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url + '?map=town')
    enter(page)
    page.wait_for_function("images.hall && images.street")
    assert page.evaluate("Touch.on") is True
    box = page.locator('#world').bounding_box()
    assert round(box['width']) == 390 and round(box['height']) == 760
    assert page.evaluate("VH") > 800
    assert not page.is_visible('.pad')
    assert page.is_visible('#act') and page.is_visible('#agenda') and page.is_visible('#time')
    assert page.evaluate("getComputedStyle(document.body).userSelect") == 'none'
    # Everything that can be pressed stays on the screen.
    for name in ('#act', '#agenda', '#bank', '#travel', '#phone-open'):
        b = page.locator(name).bounding_box()
        assert b['x'] >= 0 and b['x'] + b['width'] <= 390 and b['y'] >= 0 and b['y'] + b['height'] <= 760, name

    # The stick: press, slide, and he walks that way until the thumb lifts.
    page.evaluate("game.minute=1050;syncWorld();goTo('street',[1100,1215],'down')")
    page.wait_for_timeout(300)
    assert page.evaluate("mapZoom") == 0.8
    start = page.evaluate("p.x")
    cdp = context.new_cdp_session(page)
    def touch(kind, x, y):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y}]})
    touch('touchStart', 120, 500)
    touch('touchMove', 170, 505)
    page.wait_for_function("!document.querySelector('#stick').hidden")
    page.wait_for_function(f"p.x>{start}+40")
    assert page.evaluate("p.dir") == 'right'
    touch('touchEnd', 0, 0)
    page.wait_for_function("document.querySelector('#stick').hidden && !keys.size")
    page.wait_for_timeout(250)
    rest = page.evaluate("p.x")
    page.wait_for_timeout(250)
    assert page.evaluate("p.x") == rest

    # A tap on the apartment stairs walks there and goes in.
    page.evaluate("goTo('street',[1160,1215],'down')")
    page.wait_for_timeout(500)
    spot = page.evaluate("""(()=>{const s=layout.street.spots.find(s=>s[0]==='home'),r=cv.getBoundingClientRect();
      const x=(s[3]+s[5])/2,y=(s[4]+s[6])/2;
      return [(x-camera.x)*mapZoom/VW*r.width+r.left,(y-camera.y)*mapZoom/VH*r.height+r.top];})()""")
    page.touchscreen.tap(spot[0], spot[1])
    page.wait_for_function("room==='hall'")
    # A tap on open ground just walks.
    page.evaluate("goTo('street',[1100,1215],'down')")
    page.wait_for_timeout(500)
    page.touchscreen.tap(300, 420)
    page.wait_for_function("p.moving")
    page.wait_for_function("!p.moving && !keys.size")
    assert page.evaluate("room") == 'street'
    # Small rooms sit in the middle of the tall screen.
    page.evaluate("goTo('hall')")
    page.wait_for_timeout(400)
    assert page.evaluate("camera.y") < 0
    # Talks fill the screen with a text box along the bottom; tapping the text goes on.
    page.evaluate("conversation={who:'tamaki',kind:'door',index:0};updateTalk();call202.showModal()")
    page.wait_for_function("call202.open")
    box = page.locator('#call202').bounding_box()
    assert round(box['width']) == 390 and round(box['height']) == 760
    copy = page.locator('#call202 .talk-copy').bounding_box()
    assert copy['y'] > 380 and copy['y'] + copy['height'] <= 760
    art = page.locator('#call202 .talk-art').bounding_box()
    assert art['y'] + art['height'] <= copy['y'] + 6 and art['height'] > 200
    first = page.inner_text('#ritsu-line')
    page.locator('#call202 .talk-copy').tap()
    page.wait_for_function("document.querySelector('#ritsu-line').textContent!==%r" % first)
    page.evaluate("call202.close()")
    # A picture, once shown, stays for the rest of its scene.
    page.wait_for_function("images.izakaya")
    page.evaluate("game.day=3;game.minute=1050;syncWorld();goTo('izakaya');p.x=220;p.y=515")
    page.wait_for_function("spot()?.[0]==='counter'")
    page.evaluate("interact()")
    page.wait_for_function("call202.open")
    page.evaluate("next202.click()")
    page.wait_for_function("document.querySelector('#illustration').src.includes('tamaki-izakaya-table')")
    page.evaluate("next202.click();next202.click()")
    assert page.is_visible('#illustration') and not page.is_visible('#call202 .talk-art')
    page.evaluate("call202.close();goTo('hall')")
    # The extra buttons stay out of the way until asked for.
    assert not page.is_visible('#mode')
    page.click('text=その他')
    assert page.is_visible('#mode')
    assert not errors, errors
    browser.close()
print('touch ok')
