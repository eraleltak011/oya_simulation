"""Optional browser test of the developer screen. Run with python3 tests/debug.py and Playwright."""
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

SAVE = "JSON.stringify(game) + localStorage.getItem(World.key)"


def check(page, url):
    page.goto(url)
    enter(page)
    page.wait_for_function("images.hall")
    assert page.locator("#debug-open").count() == 0
    page.goto(url + "?debug=1")
    enter(page)
    page.goto(url)
    enter(page)
    page.wait_for_function("images.hall")
    if page.is_visible("#intro"):
        page.click("#intro-skip")
    before = page.evaluate(SAVE)
    page.click("#debug-open")
    assert page.locator("#debug-events li").count() == page.evaluate("relationshipEvents.length")
    # Raising obedience on the copy opens the heavier requests.
    obedience = page.locator("#debug-state .who").first.locator("input[type=number]").nth(3)
    obedience.fill("45")
    obedience.blur()
    page.locator("#debug-events li", has_text="tamaki_arrears").get_by_text("再生").click()
    page.click("#next202")
    page.click("#next202")
    page.locator("#talk-choices button", has_text="代わりに").click()
    page.locator("#talk-choices button", has_text="下着").click()
    page.click("#next202")
    assert page.get_attribute("#talk-portrait", "src") == "standing/tamaki/lace.png"
    page.click("#next202")
    page.wait_for_function("document.querySelector('#debug').open")
    assert "服従+" in page.inner_text("#debug-log")
    page.locator("#debug-events li", has_text="tea_for_three_invite").get_by_text("台本").click()
    assert "行きます。約束です" in page.inner_text("#debug-script")
    page.click("#debug-close")
    assert page.evaluate(SAVE) == before
    page.goto(url + "?debug=0")
    enter(page)
    page.wait_for_function("images.hall")
    assert page.locator("#debug-open").count() == 0


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        try:
            check(browser.new_page(viewport={"width": 390, "height": 844}), f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()
