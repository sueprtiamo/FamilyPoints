"""Exercise the assembled page on two signed-in devices against a temporary SQLite database."""
import gc
import json
import os
import tempfile
from io import BytesIO
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def authenticate(page):
    page.locator('#f1').fill(datetime.now(timezone(timedelta(hours=8))).strftime('%H%M')[::-1])
    page.locator('#dok').click()
    expect(page.locator('#f1')).to_be_hidden()


def exercise(browser, handler_class, html):
    origin = 'https://family-test.invalid'

    def serve_fixture(route):
        url = urlsplit(route.request.url)
        if url.hostname != 'family-test.invalid':
            return route.abort()
        if url.path == '/':
            return route.fulfill(content_type='text/html; charset=utf-8', body=html)
        if url.path not in ('/api/auth', '/api/state'):
            return route.fulfill(status=404, body='')
        headers = {'Origin': 'https://gao.aibosc.com', 'Content-Type': 'application/json',
                   'Cookie': route.request.all_headers().get('cookie', '')}
        body = route.request.post_data_buffer or b''
        headers['Content-Length'] = str(len(body))
        handler = handler_class.__new__(handler_class)
        handler.path, handler.headers, handler.rfile = url.path, headers, BytesIO(body)
        handler.client_address = ('127.0.0.1', 0)
        def reply(status, payload, cookie=None):
            response_headers = {'Set-Cookie': cookie} if cookie else {}
            route.fulfill(status=status, headers=response_headers, json=payload)
        handler.reply = reply
        if route.request.method == 'GET':
            handler.do_GET()
        else:
            handler.do_POST()

    def open_device(width, height):
        context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=True)
        context.route('**/*', serve_fixture)
        page = context.new_page()
        page.goto(origin, wait_until='domcontentloaded')
        authenticate(page)
        expect(page.locator('#childSummary0')).to_contain_text('小海星')
        return page

    phone = open_device(390, 844)
    tablet = open_device(768, 1024)
    for page, stacked in ((phone, True), (tablet, False)):
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        expect(page.locator('#cards button[aria-pressed="true"]')).to_have_count(1)
        page.locator('#prev').click()
        page.locator('#goToday').click()
        calendar = page.locator('.planner-calendar').bounding_box()
        tasks = page.locator('.planner-tasks').bounding_box()
        assert (tasks['y'] > calendar['y']) == stacked
    phone.locator('[data-child="0"][data-tid="1"]').check()
    phone.locator('#bBonus').click()
    phone.locator('[data-a="bonus-kid"][data-i="0"]').click()
    phone.locator('[data-bonus="-1"]').click()
    expect(phone.locator('.fp-bonus-list')).to_contain_text('待家长审核')
    phone.locator('#dcancel').click()
    expect(tablet.locator('#childSummary0')).to_contain_text('1 项待审核', timeout=12000)
    tablet.locator('#bParent').click()
    authenticate(tablet)
    expect(tablet.locator('[data-a="ok"]')).to_have_count(2)
    tablet.locator('[data-a="fp-parent-edit"]').click()
    tablet.locator('#fp-parent-name').fill('新的阅读任务')
    tablet.locator('#fp-parent-points').select_option('5')
    tablet.locator('#dok').click()
    for _ in range(2):
        tablet.locator('[data-a="ok"]').first.click()
    tablet.locator('[data-section="gifts"]').click()
    tablet.locator('#npz').fill('海星贴纸')
    tablet.locator('[data-a="ap"]').click()
    tablet.locator('#dcancel').click()
    expect(phone.locator('#childSummary0')).to_contain_text('⭐ 3', timeout=12000)
    task = phone.locator('.task-column').first.locator('.task-line')
    expect(task).to_contain_text('阅读')
    expect(task).to_contain_text('+2分')
    expect(task).not_to_contain_text('新的阅读任务')
    phone.locator('#bShop').click()
    phone.locator('[data-shop-child="0"]').click()
    expect(phone.locator('.shop-gifts').first).to_contain_text('海星贴纸')
    phone.locator('[data-shop-gift="0"]').click()
    phone.locator('#dok').click()
    expect(phone.locator('#dt')).to_have_text('兑换成功')
    tablet.reload()
    expect(tablet.locator('#childSummary0')).to_contain_text('⭐ 1')
    tablet.locator('#bShop').click()
    tablet.locator('[data-shop-child="0"]').click()
    expect(tablet.locator('.shop-gifts').last).to_contain_text('海星贴纸')
    expect(tablet.locator('.shop-gifts').last).to_contain_text('-2 分')
    tablet.locator('#dcancel').click()
    tablet.locator('#bRank').click()
    expect(tablet.locator('.fp-rank-row').first).to_contain_text('3 分')
    expect(tablet.locator('.fp-rank-row').last).to_contain_text('0 分')


def main():
    html = Path(__file__).with_name('index.html').read_bytes()
    with tempfile.TemporaryDirectory() as directory:
        os.environ.update(FP_PUBLIC='0', FP_DB=str(Path(directory) / 'family.sqlite3'))
        import server
        server.db.close()
        family = {'kids': [{'name': name, 'img': '', 'tasks': [{'id': 1, 't': '阅读', 'p': 2}], 'e': []}
                           for name in ['小海星', '小海豚']], 'prizes': [], 'cost': 2}
        with closing(server.connect()) as db, db:
            db.execute('INSERT INTO state VALUES (1,1,?)', (json.dumps(family),))

        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel='chrome', args=['--no-proxy-server'])
            try:
                exercise(browser, server.Handler, html)
            finally:
                browser.close()
                gc.collect()
    print('PASS: phone submission, iPad review, task snapshots, synced gifts, receipt and ranking')


if __name__ == '__main__':
    main()
