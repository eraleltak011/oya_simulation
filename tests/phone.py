"""Optional phone flow test. Run with python3 tests/phone.py and Playwright."""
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


def check(page, url):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(5000)
    page.goto(url)
    enter(page)
    if page.is_visible('#intro'):
        page.click('#intro-skip')
    click = page.click

    def contact(who):
        click("#phone-open")
        click(f'[data-contact="{who}"]')

    def finish(who):
        page.wait_for_selector("#call202[open]")
        assert page.evaluate("conversation.kind") == "appointment"
        assert page.evaluate("conversation.who") == who
        for _ in range(4):
            click("#next202")
        assert page.evaluate("id => game.bonds[id].points", who) == 1
        assert page.evaluate("id => game.phone[id].plan", who) is None

    contact("tamaki")
    click('[data-topic="small"]')
    click('[data-topic="invite"]')
    click("#phone-close")
    page.reload()
    enter(page)
    contact("tamaki")
    click(".phone-primary")
    click(".phone-primary")
    finish("tamaki")

    contact("ritsu")
    click('[data-topic="invite"]')
    assert page.evaluate("!!game.phone.ritsu.pending")
    # She is at work in the evening: the answer comes at night, for tomorrow's midday.
    click("#phone-replies button")
    click(".phone-primary")
    assert page.evaluate("World.slot(game).id") == "night"
    click(".phone-primary")
    click(".phone-primary")
    assert page.evaluate("[game.day, World.slot(game).id].join()") == "1,day"
    finish("ritsu")

    click("#phone-open")
    for app, dialog in [("bank", "life-dialog"), ("map", "life-dialog"),
                        ("rent", "rent-dialog"), ("agenda", "life-dialog")]:
        click(f'[data-app="{app}"]')
        assert page.is_visible("#" + dialog)
        page.keyboard.press("Escape")
        click("#phone-open")
    click("#phone-close")
    page.evaluate("advanceTime(225)")
    contact("tamaki")
    click('[data-topic="schedule"]')
    assert page.evaluate("!!game.phone.tamaki.pending")
    click("#phone-replies button")
    click(".phone-primary")
    assert page.evaluate("game.day") == 1
    click("#phone-close")
    # Ritsu was met today, so her morning question arrives after the night.
    page.evaluate("advanceTime(1440-game.minute)")

    page.set_viewport_size({"width": 320, "height": 568})
    contact("ritsu")
    click('[data-topic="invite"]')
    click('[data-topic="first"]')
    assert not page.is_visible('[data-topic="second"]')
    assert page.evaluate("game.phone.ritsu.log.at(-1).text === Phone.contacts.ritsu.first[1]")
    assert page.evaluate("document.documentElement.scrollWidth") == 320
    page.goto(url + "?mode=wardrobe")
    assert not page.is_visible("#phone-open")
    assert not errors, errors


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        try:
            check(browser.new_page(viewport={"width": 375, "height": 740}),
                  f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()
