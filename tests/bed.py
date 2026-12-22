from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from shutil import which
from playwright.sync_api import sync_playwright

def enter(page):
    """Leave the title screen: continue a save, or start a new game."""
    if page.locator('#start-menu').count() and page.is_visible('#start-menu'):
        page.click('#start-continue' if page.is_visible('#start-continue') else '#start-new')
with ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory="dist")) as server, sync_playwright() as pw:
 Thread(target=server.serve_forever,daemon=True).start()
 browser=pw.chromium.launch(executable_path=which("chromium"))
 page=browser.new_page(viewport={"width":390,"height":820})
 page.goto(f"http://127.0.0.1:{server.server_port}/")
 enter(page)
 if page.is_visible('#intro'):
     page.click('#intro-skip')
 page.evaluate("game.minute=1211;syncWorld();Object.assign(p,{x:333,y:205});interact()")
 page.click("#next202")
 page.click("#enter202")
 page.wait_for_function("room==='ritsu' && bedRoom")
 page.evaluate("p.x=130;p.y=210;interact()")
 assert page.evaluate("seated && conversation.who==='ritsu' && conversation.kind==='hello'")
 page.screenshot(path="/workspace/bed-game.png")
 for _ in range(3): page.click("#next202")
 assert page.evaluate("game.bonds.ritsu.hadBed")
 page.click("#stand")
 assert page.evaluate("!seated")
 browser.close()
 server.shutdown()
