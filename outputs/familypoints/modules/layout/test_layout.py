"""Run with uv run --with playwright python -B modules/layout/test_layout.py."""

import calendar
import os
import re
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

from integrate import apply


HOME = Path(__file__).resolve().parents[2] / "index.html"
ORIGIN = "https://family-layout.invalid"
STATE = {
    "kids": [{"name": name, "img": "", "tasks": [], "e": []} for name in ("测试甲", "测试乙")],
    "cost": 10,
    "prizes": [f"测试礼物{i}" for i in range(80)],
}


def confirm_close_access(page):
    assert page.locator("#dcancel").evaluate("""button => {
      const rect = button.getBoundingClientRect();
      const dialog = button.closest('dialog').getBoundingClientRect();
      return rect.width >= 44 && rect.height >= 44 && rect.top >= 0 &&
        rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= dialog.top &&
        document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === button;
    }""")


def swipe_calendar(context, page, strip):
    strip.scroll_into_view_if_needed()
    strip.evaluate("s => s.scrollLeft = 0")
    bounds = strip.bounding_box()
    start = bounds["x"] + bounds["width"] * 0.85
    y = bounds["y"] + bounds["height"] / 2
    session = context.new_cdp_session(page)
    try:
        for step in range(7):
            x = start - bounds["width"] * 0.1 * step
            session.send("Input.dispatchTouchEvent", {
                "type": "touchMove" if step else "touchStart",
                "touchPoints": [{"x": x, "y": y}],
            })
        session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        page.wait_for_function("document.querySelector('#strip').scrollLeft > 40")
        assert not page.locator("#dlg").is_visible()
    finally:
        session.detach()


def check_layout(browser, html, width, height, touch):
    context = browser.new_context(
        viewport={"width": width, "height": height}, is_mobile=touch, has_touch=touch,
        reduced_motion="reduce", service_workers="block",
    )

    def serve(route):
        if route.request.url == ORIGIN + "/":
            route.fulfill(body=html, content_type="text/html; charset=utf-8")
        elif route.request.url == ORIGIN + "/api/state" and route.request.method == "GET":
            route.fulfill(json={"version": 1, "state": STATE})
        else:
            route.abort()

    context.route("**/*", serve)
    try:
        page = context.new_page()
        page.goto(ORIGIN + "/")
        strip = page.locator("#strip")
        strip.wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        year, month = page.evaluate("[new Date().getFullYear(), new Date().getMonth()+1]")
        assert strip.locator(".day").count() == calendar.monthrange(year, month)[1]
        if touch:
            swipe_calendar(context, page, strip)
        strip.evaluate("s => s.scrollLeft = s.scrollWidth")
        assert strip.evaluate("s => Math.abs(s.scrollWidth - s.clientWidth - s.scrollLeft) <= 2")
        assert page.locator("#scene #wheelRot").count() == 1
        page.locator(".scn summary").click()
        if touch:
            for selector in ["#next", "#prev", "#btnWheel", "#bShop"]:
                bounds = page.locator(selector).bounding_box()
                assert bounds["width"] >= 44 and bounds["height"] >= 44, selector
        original = page.locator("#mt").inner_text()
        page.locator("#next").click()
        assert page.locator("#mt").inner_text() != original
        page.locator("#prev").click()
        assert page.locator("#mt").inner_text() == original

        page.locator("#bShop").click()
        page.locator("#dlg[open]").wait_for()
        confirm_close_access(page)
        form = page.locator("#dlg > form")
        assert form.evaluate("f => { f.scrollTop = f.scrollHeight; return f.scrollTop > 0 }")
        confirm_close_access(page)
        if touch:
            page.set_viewport_size({"width": height, "height": width})
            confirm_close_access(page)
        page.locator("#dcancel").click()
        assert not page.locator("#dlg").is_visible()

        page.locator("#bParent").focus()
        page.keyboard.press("Space")
        page.keyboard.press("Tab")
        focused = page.locator("#dlg :focus-visible")
        assert focused.count() == 1 and focused.evaluate("e => getComputedStyle(e).outlineStyle != 'none'")
        page.keyboard.press("Escape")
        assert not page.locator("#dlg").is_visible()
        assert page.evaluate("document.activeElement.id") == "bParent"
    finally:
        context.close()


def main():
    source = HOME.read_text(encoding="utf-8")
    html = apply(source)
    assert apply(html) == html
    block = r'<style id="familypoints-layout">.*?</style>\n?'
    assert re.sub(block, "", html, flags=re.S) == re.sub(block, "", source, flags=re.S)
    candidates = [os.getenv("LAYOUT_BROWSER"), shutil.which("chromium"), shutil.which("google-chrome"),
                  r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                  r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"]
    executable = next((path for path in candidates if path and Path(path).is_file()), None)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=executable)
        try:
            for width, height, touch in [(320, 568, True), (844, 390, True),
                                         (768, 1024, True), (1194, 834, True), (1280, 800, False)]:
                check_layout(browser, html, width, height, touch)
                print(f"Passed {width} x {height} (touch={touch})")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
