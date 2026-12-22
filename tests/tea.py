"""Run with python3 tests/tea.py and Playwright. TEA_SHOTS optionally saves review images."""
import base64
import os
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


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page, url):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(5000)
    path = os.environ.get("TEA_SHOTS")
    click, ev = page.click, page.evaluate

    def shot(name):
        if path:
            page.wait_for_timeout(250)
            page.screenshot(path=str(Path(path) / (name + ".png")))

    def visit():
        page.goto(url)
        enter(page)
        if page.is_visible('#intro'):
            page.click('#intro-skip')
        ev("game.minute=1230;syncWorld()")
        page.wait_for_function("!schedule.tamaki.passing", timeout=9000)
        ev("Object.assign(p,{x:161,y:205});interact()")
        click("#next202")
        click("#enter202")
        page.wait_for_function("room==='room'")

    visit()
    assert ev("teaRoom!==null && !seated && teaState()==='solo'")
    for state in (["empty", "solo", "pair"] if path else []):
        encoded = ev("""state=>{
            const view=document.createElement('canvas');
            view.width=1344;view.height=960;
            const ctx=view.getContext('2d');
            ctx.scale(2,2);
            teaRoom.draw(ctx,state);
            return view.toDataURL();
        }""", state)
        (Path(path) / (state + ".png")).write_bytes(base64.b64decode(encoded.split(",")[1]))
    assert ev("occupied(146,240)&&occupied(154,336)&&!occupied(200,300)")
    page.keyboard.down("ArrowUp")
    page.wait_for_function("p.y<310")
    page.keyboard.up("ArrowUp")
    page.keyboard.down("ArrowLeft")
    page.wait_for_function("spot()?.[0]==='sit'")
    page.keyboard.up("ArrowLeft")
    shot("walk201")
    # A conversation outside earlier today shouldn't skip the first tea scene.
    ev("World.meet(game,'tamaki')")
    click("#act")
    assert ev("seated && teaState()==='pair' && conversation.who==='tamaki' && conversation.kind==='hello'")
    shot("talk201")
    for _ in range(3):
        click("#next202")
    click("#outfit-talk")
    click("#next202")
    click("#try-outfit")
    page.wait_for_function("trial!==null")
    assert ev("!seated && teaState()==='empty'")
    click("#mode")
    assert ev("seated && teaState()==='pair' && game.bonds.tamaki.points===1")
    shot("seat201")
    click("#stand")
    assert ev("!seated && mapZoom===1 && spot()[0]==='sit'")
    click("#act")
    assert ev("conversation.kind==='later' && JSON.parse(localStorage.getItem(World.key)).bonds.tamaki.hadTea")
    click("#close202")
    page.keyboard.down("ArrowRight")
    page.wait_for_function("!seated")
    page.keyboard.up("ArrowRight")
    ev("p.x=252;p.y=282;interact()")
    click("#close202")
    # The night ends; by midday she has left for work, so nobody answers the door.
    ev("advanceTime(240)")
    assert ev("for(const id of ['tamaki_sale_rumor','ritsu_sale_rumor'])game.relations.seen[id]={count:1,last:0};game.day===1 && World.slot(game).id==='morning'")
    ev("passTime()")
    page.wait_for_function("schedule.tamaki.room===null", timeout=9000)
    assert ev("room==='hall' && !teaRoom && !seated && mapZoom===1")
    ev("Object.assign(p,{x:161,y:205});interact()")
    assert ev("!call202.open")
    page.route("**/landlord-seat.webp", lambda route: route.abort())
    visit()
    assert ev("!teaRoom && !seated && tamaki.x===277")
    page.goto(url+"?mode=wardrobe")
    assert ev("!teaRoom && !seated && !apartment")
    assert not errors, errors


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        try:
            check(browser.new_page(viewport={"width": 390, "height": 820}),
                  f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()
