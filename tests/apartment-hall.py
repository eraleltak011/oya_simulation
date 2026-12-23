"""Walk the layered hall, enter each room and use the stairs."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

def enter(page):
    """Leave the title screen: continue a save, or start a new game."""
    if page.locator('#start-menu').count() and page.is_visible('#start-menu'):
        page.click('#start-continue' if page.is_visible('#start-continue') else '#start-new')

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

root=Path(__file__).resolve().parents[1]/'dist'
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=which('chromium'))
    url=f'http://127.0.0.1:{server.server_port}/'
    page=browser.new_page(viewport={'width':390,'height':820})
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(url)
    enter(page)
    page.click('#intro-skip')
    page.wait_for_function('hallKit && images.street && teaKit && bedKit')
    page.evaluate("game.minute=1230;syncWorld();Object.assign(p,{x:160,y:200});")
    page.wait_for_function("spot()?.[0]==='knock201'")
    if os.environ.get('HALL_SHOT'):
        page.screenshot(path=os.environ['HALL_SHOT'])
    page.click('#act')
    page.click('#next202')
    page.click('#enter202')
    assert page.evaluate("room==='room' && teaRoom")
    page.evaluate("goTo('hall',[335,200],'up');game.minute=1230;syncWorld()")
    page.wait_for_function("spot()?.[0]==='knock202'")
    page.click('#act')
    page.click('#next202')
    page.click('#enter202')
    assert page.evaluate("room==='ritsu' && bedRoom")
    # The rail keeps him on the floor, and the stairs lead out on foot.
    page.evaluate("goTo('hall',[50,222],'down')")
    assert page.evaluate("occupied(200,250)") is True
    page.keyboard.down('ArrowDown')
    page.wait_for_function("spot()?.[0]==='stairs'")
    page.wait_for_function("room==='street'")
    page.keyboard.up('ArrowDown')
    assert page.evaluate("Street.walkable(p.x,p.y)")
    # Back in by the same stairs, at their foot; the button on the stairs also leads out.
    page.click('#travel')
    assert page.evaluate("room==='hall' && hallKit.walkable(p.x,p.y) && p.y>300 && spot()?.[0]==='stairs'")
    page.click('#act')
    assert page.evaluate("room==='street'")
    page.click('#travel')
    page.set_viewport_size({'width':320,'height':568})
    assert page.evaluate('document.documentElement.scrollWidth')==320
    assert not errors,errors

    # A missing layer must leave the old map, collision and travel usable.
    fallback=browser.new_page(viewport={'width':390,'height':820})
    fallback.route('**/apartment-hall/layers/background.webp',lambda route:route.abort())
    fallback.goto(url)
    enter(fallback)
    fallback.click('#intro-skip')
    fallback.wait_for_function('images.hall && images.street')
    fallback.wait_for_timeout(1200)
    assert fallback.evaluate('!hallKit && !hallPending')
    assert fallback.evaluate("room==='hall' && !occupied(160,200)")
    fallback.click('#travel')
    assert fallback.evaluate("room==='street'")
    browser.close()
    server.shutdown()
