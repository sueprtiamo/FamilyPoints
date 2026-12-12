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
    expect(page.locator('#dlg:modal')).to_be_visible()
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
    phone.locator('[data-bonus="-1"][data-i="0"]').click()
    expect(phone.locator('#planner')).to_be_visible()
    phone.locator('#bBonus').click()
    expect(phone.locator('.fp-bonus-list').first).to_contain_text('已到账')
    phone.locator('#dcancel').click()
    expect(tablet.locator('#childSummary0')).to_contain_text('⭐ 3', timeout=12000)
    tablet.locator('#bParent').click()
    expect(tablet.locator('[data-section="reviews"]')).to_have_count(0)
    tablet.locator('[data-section="0"]').click()
    tablet.locator('[data-section="profile"]').click()
    image_hex = tablet.evaluate("""() => {
      const canvas = document.createElement('canvas');
      canvas.width = 120;
      canvas.height = 60;
      const drawing = canvas.getContext('2d');
      drawing.fillStyle = 'red';
      drawing.fillRect(0, 0, 60, 60);
      drawing.fillStyle = 'blue';
      drawing.fillRect(60, 0, 60, 60);
      return Array.from(atob(canvas.toDataURL('image/png').split(',')[1]),
        char => char.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    }""")
    tablet.locator('[data-up="0"]').set_input_files({
        'name': 'avatar.png', 'mimeType': 'image/png', 'buffer': bytes.fromhex(image_hex),
    })
    expect(tablet.locator('.avatar-preview img')).to_be_visible()
    tablet.locator('#avatar-x').press('End')
    tablet.locator('#avatar-zoom').press('End')
    expect(tablet.locator('.avatar-preview img')).to_have_css('object-position', '100% 50%')
    tablet.locator('#dok').click()
    expect(tablet.locator('.parent-profile img')).to_have_css('object-position', '100% 50%')
    tablet.locator('[data-a="avatar-position"]').click()
    expect(tablet.locator('#avatar-x')).to_have_value('100')
    tablet.locator('[data-a="avatar-cancel"]').click()
    tablet.locator('[data-section="0"]').click()
    tablet.locator('[data-view="daily"]').click()
    tablet.locator('[data-a="star-plus"]').click()
    expect(tablet.locator('.parent-stars strong')).to_have_text('可用星星 · 4')
    tablet.locator('[data-a="star-minus"]').click()
    expect(tablet.locator('.parent-stars strong')).to_have_text('可用星星 · 3')
    expect(tablet.locator('.parent-stars-history li')).to_have_count(2)
    tablet.locator('[data-a="fp-parent-edit"]').click()
    tablet.locator('#fp-parent-name').fill('新的阅读任务')
    tablet.locator('#fp-parent-points').select_option('5')
    tablet.locator('#dok').click()
    expect(tablet.locator('[data-view="daily"]')).to_have_attribute('aria-pressed', 'true')
    tablet.locator('[data-view="bonus"]').click()
    rows = tablet.locator('[data-sort-key="bonus"] .project-sort-row')
    first_grip = rows.nth(0).locator('.project-grip')
    second_grip = rows.nth(1).locator('.project-grip')
    first_grip.scroll_into_view_if_needed()
    second_grip.scroll_into_view_if_needed()
    start, end = first_grip.bounding_box(), second_grip.bounding_box()
    x = start['x'] + start['width'] / 2
    start_y = start['y'] + start['height'] / 2
    end_y = end['y'] + end['height'] / 2 + 12
    touch = tablet.context.new_cdp_session(tablet)
    touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': start_y}]})
    touch.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': end_y}]})
    touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    touch.detach()
    expect(rows.nth(0)).to_contain_text('做计算')
    rows.nth(1).locator('.project-grip').press('ArrowUp')
    expect(rows.nth(0)).to_contain_text('做家务')
    tablet.locator('details[name="parent-bonus"] summary').first.click()
    tablet.locator('#bonus-0-0-name').fill('海星练琴')
    tablet.locator('#bonus-0-0-points').fill('4')
    tablet.locator('[data-a="bonus-edit"][data-i="0"][data-j="0"][data-mode="save"]').click()
    expect(tablet.locator('[data-view="bonus"]')).to_have_attribute('aria-pressed', 'true')
    expect(tablet.locator('#bonus-0-0-name')).to_be_visible()
    expect(tablet.locator('#bonus-0-0-name')).to_have_value('海星练琴')
    tablet.locator('[data-view="penalties"]').click()
    tablet.locator('details[name="parent-bonus"] summary').last.click()
    tablet.locator('#penalty-0--1-name').fill('忘记收书')
    tablet.locator('#penalty-0--1-points').fill('-1')
    tablet.locator('[data-a="bonus-edit"][data-penalty="true"][data-mode="save"]').click()
    expect(tablet.locator('[data-view="penalties"]')).to_have_attribute('aria-pressed', 'true')
    expect(tablet.locator('[data-sort-key="penalties"]')).to_contain_text('忘记收书')
    expect(tablet.locator('#penalty-0--1-name')).to_be_visible()
    expect(tablet.locator('#penalty-0--1-name')).to_have_value('')
    tablet.locator('[data-view="gifts"]').click()
    tablet.locator('details[name="parent-gift"] summary').last.click()
    tablet.locator('#npz').fill('海星贴纸')
    tablet.locator('[data-a="gift-save"]').click()
    tablet.locator('[data-section="1"]').click()
    tablet.locator('details[name="parent-gift"] summary').last.click()
    tablet.locator('#npz').fill('海豚画册')
    tablet.locator('#gift--1-price').fill('5')
    tablet.locator('[data-a="gift-save"]').click()
    tablet.locator('#dcancel').click()
    expect(phone.locator('#childSummary0')).to_contain_text('⭐ 3', timeout=12000)
    phone.wait_for_function(
        "name => JSON.parse(localStorage.getItem('kidpoints.v2')).kids[0].penalties?.some(item => item.name === name)",
        arg='忘记收书', timeout=12000,
    )
    phone.locator('#bBonus').click()
    expect(phone.locator('.fp-bonus-list').first).to_contain_text('做家务 +1分')
    expect(phone.locator('.penalty-list')).to_contain_text('忘记收书')
    phone.locator('[data-a="bonus-child"][data-i="1"]').click()
    expect(phone.locator('[data-a="bonus-child"][data-i="1"]')).to_have_attribute('aria-pressed', 'true')
    expect(phone.locator('.penalty-list')).to_have_count(0)
    expect(phone.locator('.fp-bonus-list')).not_to_contain_text('海星练琴')
    phone.locator('#dcancel').click()
    task = phone.locator('.task-column').first.locator('.task-line')
    expect(task).to_contain_text('阅读')
    expect(task).to_contain_text('+2分')
    expect(task).not_to_contain_text('新的阅读任务')
    phone.wait_for_function(
        "gift => JSON.parse(localStorage.getItem('kidpoints.v2')).kids[1].gifts?.some(item => item.name === gift)",
        arg='海豚画册', timeout=12000,
    )
    phone.locator('#bShop').click()
    phone.locator('[data-shop-child="1"]').click()
    expect(phone.locator('.shop-gifts').first).to_contain_text('海豚画册 5 星')
    expect(phone.locator('.shop-gifts').first).not_to_contain_text('海星贴纸')
    expect(phone.locator('[data-shop-gift="0"]')).to_be_disabled()
    phone.locator('[data-shop-child="0"]').click()
    expect(phone.locator('.shop-gifts').first).to_contain_text('海星贴纸 2 星')
    expect(phone.locator('.shop-gifts').first).not_to_contain_text('海豚画册')
    phone.locator('[data-shop-gift="0"]').click()
    phone.locator('#dok').click()
    expect(phone.locator('#syncStatus')).to_contain_text('兑换成功')
    expect(phone.locator('#planner')).to_be_visible()
    expect(phone.locator('[data-child="0"][data-tid="1"]')).to_be_disabled()
    phone.locator('#bBonus').click()
    penalty = phone.locator('.penalty-list button')
    expect(phone.locator('.penalty-list')).to_contain_text('忘记收书 -1分')
    penalty.click()
    expect(phone.locator('#dt')).to_have_text('确认扣星')
    phone.locator('[data-a="bonus-menu"]').click()
    expect(phone.locator('#childSummary0')).to_contain_text('⭐ 1')
    penalty.click()
    phone.locator('#dok').click()
    expect(phone.locator('#childSummary0')).to_contain_text('⭐ 0')
    expect(phone.locator('#syncStatus')).to_have_text('已保存到服务器')
    tablet.reload()
    expect(tablet.locator('#childSummary0')).to_contain_text('⭐ 0')
    expect(tablet.locator('#childSummary0 .m')).to_have_css('width', '80px')
    expect(tablet.locator('#childSummary0 .avatar-crop')).to_have_css('border-top-width', '2px')
    expect(tablet.locator('#childSummary0 img')).to_have_css('object-position', '100% 50%')
    tablet.locator('#bShop').click()
    tablet.locator('[data-shop-child="0"]').click()
    expect(tablet.locator('.shop-gifts').last).to_contain_text('海星贴纸')
    expect(tablet.locator('.shop-gifts').last).to_contain_text('-2 分')
    tablet.locator('#dcancel').click()
    tablet.locator('#bRank').click()
    expect(tablet.locator('.fp-rank-row').first).to_contain_text('3 分')
    expect(tablet.locator('.fp-rank-row').last).to_contain_text('0 分')
    expires = tablet.evaluate("Number(localStorage.getItem('kidpoints.v2.verifiedUntil'))")
    tablet.clock.set_fixed_time(datetime.fromtimestamp((expires - 1) / 1000, timezone.utc))
    tablet.locator('#bParent').click()
    expect(tablet.locator('.parent-tabs')).to_be_visible()
    tablet.locator('#dcancel').click()
    tablet.clock.set_fixed_time(datetime.fromtimestamp(expires / 1000, timezone.utc))
    tablet.locator('#bParent').click()
    expect(tablet.locator('#dlg:modal')).to_be_visible()
    expect(tablet.locator('#f1')).to_be_visible()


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
    print('PASS: direct credit, cross-device sync, task snapshots, checkout and ranking')


if __name__ == '__main__':
    main()
