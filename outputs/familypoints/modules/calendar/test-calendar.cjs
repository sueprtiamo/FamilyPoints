// Run with Node, Python and Playwright. Set BROWSER_CHANNEL for a system browser.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');

async function main() {
  const html = execFileSync('python', ['-B', '-c', [
    'import sys',
    'from pathlib import Path',
    'from integrate import apply',
    "html = apply(Path('../../index.html').read_text(encoding='utf-8'))",
    'assert apply(html) == html',
    "sys.stdout.buffer.write(html.encode('utf-8'))",
  ].join('\n')], {cwd: __dirname, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});

  const date = '2024-02-15';
  const first = {
    name: '甲', img: '', avatarFrame: 'sun',
    tasks: [{id: 1, t: '阅读', p: 2}, {id: 2, t: '整理', p: 3}],
    e: [{d: date, tid: 1, t: '阅读', p: 2, s: 'ok'},
      {d: date, tid: 2, t: '整理', p: 3, s: 'wait'},
      {d: date, tid: -1, t: '额外活动', p: 1, s: 'wait'},
      {d: date, tid: 4, t: '旧任务', p: 1, s: 'ok'}],
  };
  const second = {name: '乙', img: '', tasks: [{id: 1, t: '阅读', p: 2}], e: []};
  const family = {kids: [first, second], cost: 10, prizes: []};
  const saves = [];
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || undefined});
  try {
    const page = await browser.newPage({
      viewport: {width: 375, height: 812}, timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce',
    });
    await page.clock.setFixedTime(new Date(date + 'T12:00:00+08:00'));
    await page.route('**/*', async route => {
      const request = route.request(), url = request.url();
      if (url === 'http://calendar.test/') return route.fulfill({contentType: 'text/html', body: html});
      if (url === 'http://calendar.test/api/auth') return route.fulfill({json: {ok: true}});
      if (url === 'http://calendar.test/api/state') {
        if (request.method() === 'POST') saves.push(request.postDataJSON().state);
        return route.fulfill({json: {state: saves.at(-1) || family, version: saves.length + 1}});
      }
      return route.abort();
    });

    await page.goto('http://calendar.test/');
    const days = page.locator('#strip .day'), strip = page.locator('#strip');
    const today = page.locator('#strip .today');
    const quick = page.getByRole('button', {name: '乙，今日打卡'});
    await quick.waitFor();
    assert.equal(await days.count(), 29);
    assert.equal(await days.first().locator('.dn').innerText(), '1\n四');
    assert.equal(await days.last().locator('.dn').innerText(), '29\n四');
    assert.equal(await page.locator('#strip .fut').count(), 14);
    assert.equal(await page.locator('#strip .fut [data-k]').count(), 0);
    assert.equal(await today.locator('button').count(), 2);
    assert.match(await today.locator('button').first().innerText(), /已通过 1\/2[\s\S]*1 项待审核[\s\S]*\+3分 · 待审 4分/);
    assert.equal(await today.locator('.ok').count(), 0);
    assert.equal(await today.locator('.frame-sun').count(), 1);
    assert.match(await page.locator('#childSummary0').innerText(), /⭐ 3[\s\S]*已通过 1\/2 · 1 项待审核/);
    assert(await strip.evaluate(node => node.scrollWidth > node.clientWidth && node.scrollLeft > 0));
    for (const width of [375, 1100]) {
      await page.setViewportSize({width, height: 812});
      const positions = await page.locator('#childSummary0, #mt, #childSummary1')
        .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().left));
      assert(positions[0] < positions[1] && positions[1] < positions[2]);
    }
    await days.last().scrollIntoViewIfNeeded();
    assert(await strip.evaluate(node => node.scrollLeft + node.clientWidth >= node.scrollWidth - 2));
    await days.first().scrollIntoViewIfNeeded();
    assert(await strip.evaluate(node => node.scrollLeft <= 3));
    await page.locator('#prev').click();
    assert.equal(await days.count(), 31);
    await page.locator('#prev').click();
    assert.equal(await page.locator('#mt').innerText(), '12月');
    assert.equal(await days.first().locator('button').first().getAttribute('data-d'), '2023-12-01');

    // Even from another year, the shortcut submits today's task for the correct child.
    await quick.focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#dt').innerText(), '乙 · ' + date);
    await page.locator('#db input[data-tid="1"]').check();
    await page.locator('#dok').click();
    await page.waitForFunction(() => !document.querySelector('#dlg').open);
    assert.equal(saves.at(-1).kids[1].e[0].s, 'wait');
    assert.equal(saves.at(-1).kids[1].e[0].d, date);
    assert.deepEqual(saves.at(-1).kids[0], first);
    assert.match(await page.locator('#childSummary1').innerText(), /⭐ 0[\s\S]*已通过 0\/1 · 1 项待审核/);

    await page.locator('#next').click();
    await page.locator('#next').click();
    await today.locator('button').nth(1).click();
    assert(await page.locator('#db input').isChecked());
    await page.locator('#dok').click();
    await page.locator('#bParent').click();
    await page.locator('#f1').fill('synthetic');
    await page.locator('#dok').click();
    await page.locator('[data-section="1"]').click();
    await page.locator('#db [data-a="no"]').click();
    assert.doesNotMatch(await page.locator('#childSummary1').innerText(), /待审核/);
    assert.equal(await today.locator('button.ok').count(), 0);
    await page.locator('#dcancel').click();
    await quick.click();
    assert.match(await page.locator('#db').innerText(), /被驳回/);
    await page.locator('#db input').check();
    await page.locator('#dok').click();
    await page.locator('#bParent').click();
    await page.locator('#f1').fill('synthetic');
    await page.locator('#dok').click();
    await page.locator('#db [data-a="ok"]').click();
    assert.match(await page.locator('#childSummary1').innerText(), /⭐ 2[\s\S]*已通过 1\/1/);
    assert.equal(await today.locator('button.ok').count(), 1);
    assert.equal(saves.at(-1).kids[1].e.length, 1);
    await page.locator('#dcancel').click();
    await quick.click();
    assert(await page.locator('#db input').isDisabled());
    await page.locator('#dcancel').click();
    await page.locator('#next').click();
    assert.equal(await page.locator('#strip .day.fut').count(), 31);
    assert.equal(await page.locator('#strip [data-k]').count(), 0);
    console.log('PASS: full scrollable month, mobile and desktop order, dates, daily check-in and parent review');
  } finally {
    await browser.close();
  }
}

main().catch(error => {console.error(error); process.exitCode = 1;});
