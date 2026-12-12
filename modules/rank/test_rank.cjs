const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(0, 'utf8');
const app = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
  .map(match => match[1]).find(script => script.includes('/* fp-rank-dialog */'));
assert.ok(app, 'The home page must contain the ranking handler.');

const entry = (d, p, s = 'ok', tid = 1) => ({d, tid, t: '合成记录', p, s});
const state = {cost: 10, prizes: [], kids: [
  {name: '<甲>', tasks: [], e: [
    entry('2024-11-01', 85), entry('2024-12-01', 5), entry('2024-12-31', 8),
    entry('2025-01-01', 1, 'ok', -1), entry('2025-01-05', 1), entry('2025-01-04', -10),
    {...entry('2025-01-05', -1, 'ok', -10000), kind: 'redemption'},
    entry('2025-01-04', 3, 'wait'), entry('2025-01-04', 2, 'no')
  ]},
  {name: '乙', tasks: [], e: [entry('2025-01-05', 5)]}
]};
const original = JSON.stringify(state);
const nodes = new Map();
function element(id) {
  if (!nodes.has(id)) nodes.set(id, {innerHTML: '', style: {}, scrollLeft: 0,
    querySelector() { return null; }, querySelectorAll() { return []; },
    addEventListener() {}, setAttribute(){}, classList: {toggle(){}, contains(){return false}}, showModal(){this.open=true}, show() { this.open = true; }, close() { this.open = false; }});
  return nodes.get(id);
}
class TestDate extends Date {
  constructor(...args) { super(...(args.length ? args : [2025, 0, 5, 12])); }
}
const requests = [];
const stored = [];
const env = {
  Date: TestDate, setInterval() {}, window: {addEventListener() {}},
  localStorage: {getItem: () => null, setItem: (...args) => stored.push(args)},
  document: {getElementById: element, querySelector: element},
  fetch: async (path, options) => {
    requests.push([path, options]);
    return {ok: true, json: async () => ({version: 1, state})};
  }
};

vm.runInNewContext(app, env);
setImmediate(() => {
  const writesAtBoot = stored.length;
  function open(month) {
    element('bRank').onclick();
    assert.equal(element('dlg').open, true);
    assert.equal(element('dt').textContent, '🏆 ' + month + ' 排行');
    const body = element('db').innerHTML;
    element('dcancel').onclick();
    return body;
  }
  // Ranking reads the historical entries even when their tasks no longer exist.
  const current = open('2025-01');
  assert.equal((current.match(/并列第 1 名/g) || []).length, 2);
  assert.equal((current.match(/class="fp-rank-score">5 分/g) || []).length, 2);
  assert.ok(current.includes('&lt;甲&gt;') && !current.includes('<甲>'));
  assert.ok(current.includes('上月 1–5 日获 5 分，本期持平'));
  assert.ok(current.includes('上月 1–5 日无获分记录，本期已获 5 分'));
  assert.ok(current.includes('累计获得 103 分 · 已达到 100 分里程碑，距 200 分还差 97 分'));

  element('prev').onclick();
  const december = open('2024-12');
  assert.ok(december.includes('第 1 名') && december.includes('第 2 名'));
  assert.ok(!december.includes('并列'));
  assert.ok(december.includes('class="fp-rank-score">13 分'));
  assert.ok(december.includes('上月获 85 分，本期少 72 分'));
  assert.ok(december.includes('累计获得 98 分 · 已达到 50 分里程碑，距 100 分还差 2 分'));
  assert.ok(december.includes('距离首个 1 分里程碑还差 1 分'));

  element('next').onclick();
  element('next').onclick();
  const future = open('2025-02');
  assert.ok(future.includes('这个月还没有获分记录'));
  assert.ok(future.includes('该月尚未开始'));
  assert.equal((future.match(/并列第 1 名/g) || []).length, 2);

  assert.deepEqual(requests, [['/api/state', undefined]]);
  assert.equal(stored.length, writesAtBoot);
  assert.equal(JSON.stringify(state), original);
});
