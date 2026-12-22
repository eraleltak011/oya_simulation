"""Optional browser regression test. Run with python3 tests/portrait.py and Playwright."""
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
    pending = []
    page.route("**/tamaki-portrait.png", lambda route: pending.append(route))
    page.goto(url)
    enter(page)
    if page.is_visible('#intro'):
        page.click('#intro-skip')
    page.evaluate("talkResident('ritsu', true)")
    page.wait_for_function("""() => {
        const img = document.querySelector('#talk-portrait');
        return img.naturalWidth && img.currentSrc.endsWith('ritsu-portrait.png');
    }""")
    old = page.query_selector("#talk-portrait")
    page.click("#close202")
    with page.expect_request("**/tamaki-portrait.png"):
        page.evaluate("talkResident('tamaki', true)")
    assert "環" in page.inner_text("#ritsu-name")
    # currentSrc may be empty even while Chromium still paints the old bitmap.
    assert not old.evaluate("img => img.isConnected")
    pending.pop().continue_()
    page.wait_for_function("""() => {
        const img = document.querySelector('#talk-portrait');
        return img.naturalWidth && img.currentSrc.endsWith('tamaki-portrait.png');
    }""")


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        try:
            check(browser.new_page(), f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()
