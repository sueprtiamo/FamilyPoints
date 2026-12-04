const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync(0, 'utf8');
const app = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
  .map(match => match[1]).find(script => script.includes("var KEY='kidpoints.v2'"));
const today = '2026-12-03';
const yesterday = '2026-12-02';
let now = new Date(2026, 11, 3, 18);
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
}
const names = ['做家务', '做计算', '做英语', '做运动', '百词斩', '小帮手'];
const entry = (d, tid, t, p, s) => ({d, tid, t, p, s});
const state = {kids: [
  {name: '小<米>', img: '', tasks: [], e: [
    entry(yesterday, -1, '额外积分：做家务', 1, 'ok'),
    entry(today, -2, '额外积分：做计算', 1, 'no'),
    entry(today, -3, '额外积分：做英语', 1, 'wait'),
    entry(today, -4, '额外积分：做运动', 1, 'ok'),
    entry(today, 0, '抽奖：贴纸', -1, 'ok'),
  ]},
  {name: '小雨', img: '', tasks: [], e: []}
], cost: 1, prizes: ['贴纸']};

const nodes = new Map();
function element(id) {
  if (!nodes.has(id)) nodes.set(id, {
    textContent: '', innerHTML: '', style: {}, scrollLeft: 0,
    querySelector: sel => sel === 'form' ? element('form') : null,
    querySelectorAll: () => [], focus() {}, addEventListener() {},
    showModal() { this.open = true; }, close() { this.open = false; },
  });
  return nodes.get(id);
}
const writes = [];
vm.runInNewContext(app, {
  Date: Clock, console, setInterval() {}, setTimeout() {}, clearTimeout() {},
  localStorage: {getItem() { return null; }, setItem() {}},
  window: {addEventListener() {}},
  document: {getElementById: element, querySelector: element},
  fetch: async (url, options) => {
    assert.ok(['/api/state', '/api/auth'].includes(url));
    if (options?.method === 'POST' && url === '/api/state') {
      writes.push(JSON.parse(options.body).state);
    }
    return {ok: true, json: async () => ({version: 1, state})};
  },
});
const body = () => element('db').innerHTML;
const settle = () => new Promise(resolve => setImmediate(resolve));
function buttons(markup) {
  return [...markup.matchAll(/<button\b([^>]*)>/g)].map(match =>
    Object.fromEntries([...match[1].matchAll(/data-([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]))
  );
}
function findButton(action, fields = {}, markup = body()) {
  const result = buttons(markup).find(b => b.a === action &&
    Object.entries(fields).every(([key, value]) => b[key] === String(value)));
  assert.ok(result, 'Missing rendered button ' + JSON.stringify({action, fields}));
  return result;
}
function click(dataset) {
  element('db').onclick({target: {closest: () => ({dataset})}});
}
function pick(i) {
  element('bBonus').onclick();
  click(findButton('bonus-kid', {i}));
}
function card(name) {
  const row = [...body().matchAll(/<li class="fp-bonus-card">([\s\S]*?)<\/li>/g)]
    .map(m => m[1]).find(content => content.includes('<strong>' + name + '</strong>'));
  assert.ok(row, 'Missing card ' + name);
  return row;
}
async function review(action, kidIndex, id) {
  element('bParent').onclick();
  element('f1').value = 'synthetic';
  element('dok').onclick({preventDefault() {}});
  await settle();
  const j = state.kids[kidIndex].e.findIndex(x => x.d === today && x.tid === id);
  click(findButton(action, {i: kidIndex, j}));
  await settle();
}
async function main() {
  await settle();
  element('bBonus').onclick();
  assert.match(body(), /小&lt;米&gt;.*小雨/);
  assert.doesNotMatch(body(), /type="password"/);
  click(findButton('bonus-kid', {i: 0}));
  names.forEach(card);
  assert.match(card('做家务'), /未提交/);
  assert.match(card('做计算'), /重新提交/);
  assert.match(card('做英语'), /待家长审核/);
  assert.match(card('做运动'), /已加 1 分/);
  assert.equal(buttons(card('做英语')).length + buttons(card('做运动')).length, 0);
  assert.equal(writes.length, 0);

  const tap = findButton('submit-bonus', {bonus: -1});
  click(tap);
  click(tap);
  await settle();
  assert.equal(state.kids[0].e.length, 6);
  assert.deepEqual(writes.at(-1).kids[0].e.at(-1), entry(today, -1, '额外积分：做家务', 1, 'wait'));
  assert.match(body(), /记下啦/);
  assert.match(card('做家务'), /待家长审核/);
  assert.match(element('childSummary0').innerHTML, /⭐ 1/);

  await review('no', 0, -1);
  pick(0);
  assert.match(card('做家务'), /未通过/);
  click(findButton('submit-bonus', {bonus: -1}));
  await settle();
  assert.equal(state.kids[0].e.length, 6);
  await review('ok', 0, -1);
  pick(0);
  assert.match(card('做家务'), /已加 1 分/);
  assert.match(element('childSummary0').innerHTML, /⭐ 2/);
  click(tap);
  assert.equal(state.kids[0].e.length, 6);
  assert.equal(state.kids[0].e.at(-1).s, 'ok');

  click(findButton('bonus-menu'));
  click(findButton('bonus-kid', {i: 1}));
  for (const [i, name] of names.entries()) {
    assert.match(card(name), /未提交/);
    const button = findButton('submit-bonus', {bonus: -1-i}, card(name));
    click(button);
    click(button);
    await settle();
    assert.match(card(name), /待家长审核/);
    assert.deepEqual(writes.at(-1).kids[1].e[i], entry(today, -1-i, '额外积分：' + name, 1, 'wait'));
  }
  assert.equal(state.kids[1].e.length, 6);
  assert.equal(state.kids[0].e.length, 6);
  assert.match(element('childSummary1').innerHTML, /⭐ 0/);

  pick(0);
  const oldDayButton = findButton('submit-bonus', {bonus: -2});
  now = new Date(2026, 11, 4, 0, 1);
  click(oldDayButton);
  assert.equal(state.kids[0].e.length, 6);
  click(findButton('submit-bonus', {bonus: -2, day: '2026-12-04'}));
  await settle();
  assert.equal(state.kids[0].e.at(-1).d, '2026-12-04');
  assert.deepEqual(state.kids[0].e[4], entry(today, 0, '抽奖：贴纸', -1, 'ok'));
  console.log('PASS: six activities, legacy entries, isolated children, daily limits, review and awarded balance');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
