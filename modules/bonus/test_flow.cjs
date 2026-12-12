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
    setAttribute(){}, classList: {toggle(){}, contains(){return false}}, showModal(){this.open=true}, show() { this.open = true; }, close() { this.open = false; },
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
function openBonus(index = 0) {
  element('bBonus').onclick();
  if (index) click(findButton('bonus-child', {i: index}));
}
function card(name) {
  const list = body().split('class="fp-bonus-list"')[1];
  const row = [...list.matchAll(/<li class="fp-bonus-card">([\s\S]*?)<\/li>/g)]
    .map(m => m[1]).find(content => content.includes('<strong>' + name + '</strong>'));
  assert.ok(row, 'Missing card ' + name);
  return row;
}
async function main() {
  await settle();
  element('bBonus').onclick();
  assert.match(body(), /小&lt;米&gt;.*小雨/);
  assert.doesNotMatch(body(), /type="password"/);
  names.forEach(name => card(name));
  assert.match(card('做家务'), /提交/);
  assert.match(card('做计算'), /重试/);
  assert.match(card('做英语'), /已到账/);
  assert.match(card('做运动'), /已到账/);
  assert.equal(buttons(card('做英语')).length + buttons(card('做运动')).length, 0);
  assert.equal(writes.length, 0);

  const tap = findButton('submit-bonus', {bonus: -1});
  click(tap);
  click(tap);
  await settle();
  assert.equal(state.kids[0].e.length, 6);
  assert.deepEqual(writes.at(-1).kids[0].e.at(-1), {...entry(today, -1, '额外积分：做家务', 1, 'ok'), creditedOn: today});
  assert.equal(element('dlg').open, false);
  openBonus();
  assert.match(card('做家务'), /已到账/);
  assert.match(element('childSummary0').innerHTML, /⭐ 3/);

  click(tap);
  assert.equal(state.kids[0].e.length, 6);
  assert.equal(state.kids[0].e.at(-1).s, 'ok');

  openBonus(1);
  assert.equal(buttons(body()).filter(button => button.a === 'submit-bonus' && button.i === '0').length, 0);
  for (const [i, name] of names.entries()) {
    assert.match(card(name), /提交/);
    const button = findButton('submit-bonus', {bonus: -1-i}, card(name));
    click(button);
    click(button);
    await settle();
    openBonus(1);
    assert.match(card(name), /已到账/);
    assert.deepEqual(writes.at(-1).kids[1].e[i], {...entry(today, -1-i, '额外积分：' + name, 1, 'ok'), creditedOn: today});
  }
  assert.equal(state.kids[1].e.length, 6);
  assert.equal(state.kids[0].e.length, 6);
  assert.match(element('childSummary1').innerHTML, /⭐ 6/);

  openBonus();
  const oldDayButton = findButton('submit-bonus', {bonus: -2, i: 0});
  now = new Date(2026, 11, 4, 0, 1);
  click(oldDayButton);
  assert.equal(state.kids[0].e.length, 6);
  click(findButton('submit-bonus', {bonus: -2, i: 0, day: '2026-12-04'}));
  await settle();
  assert.equal(state.kids[0].e.at(-1).d, '2026-12-04');
  assert.deepEqual(state.kids[0].e[4], entry(today, 0, '抽奖：贴纸', -1, 'ok'));
  console.log('PASS: six activities, legacy entries, isolated children, daily limits and direct awards');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
