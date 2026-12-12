// Run with Node, Python and Playwright. Set BROWSER_CHANNEL for a system browser.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require('playwright');

async function main() {
  const html = readFileSync(join(__dirname, '../../index.html'), 'utf8');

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
    const days = page.locator('#cards button');
    const firstTask = page.locator('[data-child="0"][data-tid="1"]');
    const secondTask = page.locator('[data-child="1"][data-tid="1"]');
    await firstTask.waitFor();
    assert.equal(await days.count(), 29);
    assert.equal(await days.first().getAttribute('data-day'), '2024-02-01');
    assert.equal(await days.last().getAttribute('data-day'), '2024-02-29');
    assert(await firstTask.isChecked() && await firstTask.isDisabled());
    assert.equal(await page.locator('.point-profile .frame-sun').count(), 1);
    await page.locator('#childSummary1').click();
    assert.equal(await firstTask.count(), 0);
    await days.last().click();
    assert(await secondTask.isDisabled());
    await page.locator('#prev').click();
    assert.equal(await days.count(), 31);
    await page.locator('#goToday').click();
    assert.equal(await page.locator('#cards [aria-pressed="true"]').getAttribute('data-day'), date);
    await Promise.all([page.waitForResponse(response => response.url().endsWith('/api/state') &&
      response.request().method() === 'POST'), secondTask.check()]);
    assert.deepEqual(saves.at(-1).kids[0], first);
    assert.deepEqual(saves.at(-1).kids[1].e, [{d: date, tid: 1, t: second.tasks[0].t, p: 2, s: 'ok', creditedOn: date, directTask: true}]);
    assert.match(await page.locator('#childSummary1').innerText(), /⭐ 2/);
    await secondTask.uncheck();
    assert.equal(await secondTask.isChecked(), false);
    assert.match(await page.locator('#childSummary1').innerText(), /⭐ 0/);
    await secondTask.check();
    await page.clock.setFixedTime(new Date('2024-02-16T12:00:00+08:00'));
    await page.waitForFunction(() => document.querySelector('#cards [aria-current="date"]').dataset.day === '2024-02-16');
    assert.match(await page.locator('#childSummary1').innerText(), /⭐ 2/);
    await page.clock.setFixedTime(new Date('2024-02-18T23:59:59+08:00'));
    await page.waitForFunction(() => document.querySelector('#cards [aria-current="date"]').dataset.day === '2024-02-18');
    assert.match(await page.locator('#childSummary0').innerText(), /⭐ 7/);
    const writes = saves.length;
    await page.clock.setFixedTime(new Date('2024-02-19T00:00:00+08:00'));
    await page.waitForFunction(() => document.querySelector('#childSummary0 strong').textContent.endsWith(' 0'));
    assert.equal(saves.length, writes);
    console.log('PASS: calendar selection, leap month, future dates, check-in and withdrawal');
  } finally {
    await browser.close();
  }
}

main().catch(error => {console.error(error); process.exitCode = 1;});
