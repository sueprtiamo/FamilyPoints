const parentTestEntries = [
  {d: '2026-01-04', tid: 5, t: '旧名', p: 7, s: 'wait'},
  {d: '2026-01-01', tid: 5, t: '更早已通过', p: 2, s: 'ok'},
  {d: '2026-01-02', tid: -1, t: '额外积分：做家务', p: 1, s: 'wait'}
];
const parentTestState = {
  kids: [
    {name: '小甲', img: '', tasks: [], e: []},
    {name: '小乙', img: '', avatarFrame: 'flower', tasks: [{id: 5, t: '旧名', p: 7}], e: parentTestEntries}
  ], prizes: ['贴纸'], cost: 10
};
let parentTestSaved = structuredClone(parentTestState);
window.fetch = async (path, options = {}) => {
  if (path === '/api/auth') {
    const ok = JSON.parse(options.body).password === 'synthetic';
    return {ok, json: async () => ({error: '验证失败'})};
  }
  if (path !== '/api/state') throw Error('Unexpected request ' + path);
  if (options.method === 'POST') parentTestSaved = JSON.parse(options.body).state;
  return {ok: true, json: async () => ({version: 1, state: structuredClone(parentTestSaved)})};
};

async function runParentTest(width) {
  const report = parent.document.getElementById('fp-parent-result');
  const q = selector => document.querySelector(selector);
  const click = selector => q(selector).click();
  const flush = () => new Promise(resolve => setTimeout(resolve, 0));
  const expect = (test, message) => { if (!test) throw Error(message); };
  const editor = '[data-a="fp-parent-edit"]';
  const kid = () => parentTestSaved.kids[1];
  const cloneEntries = () => JSON.stringify(kid().e);
  try {
    await flush();
    expect(innerWidth === width, 'Wrong viewport width');
    click('#bParent');
    expect(q('#f1').type === 'password', 'Parent authentication missing');
    q('#f1').value = 'wrong';
    click('#dok');
    await flush();
    expect(q('#authError').textContent && !q(editor), 'Failed authentication opened settings');
    q('#f1').value = 'synthetic';
    click('#dok');
    await flush();
    expect(q('[data-section="1"]').getAttribute('aria-pressed') === 'true', 'Wrong initial child');
    expect(q('[data-section="1"]').textContent.includes('2 待审'), 'Missing pending count');
    expect(q('[data-a="ok"]').dataset.j === '2', 'Sorted queue lost its original index');
    expect(q('.frame-flower') && !q('#npz'), 'Child profile lost its frame or mixed with gifts');
    const form = q('#dlg form');
    expect(form.scrollWidth <= form.clientWidth + 1, 'Parent controls overflow horizontally');
    const before = cloneEntries();
    click(editor);
    expect(q('#fp-parent-points').value === '7', 'Legacy score changed on open');
    q('#fp-parent-name').value = '   ';
    click('#dok');
    expect(q('#fp-parent-error').textContent && q('#dlg').open, 'Blank name was accepted');
    q('#fp-parent-name').value = '未保存';
    click('[data-a="fp-parent-back"]');
    expect(kid().tasks[0].t === '旧名', 'Cancel wrote the edit');
    click(editor);
    q('#fp-parent-name').value = '  阅读<绘本>  ';
    q('#fp-parent-points').value = '3';
    click('#dok');
    await flush();
    expect(kid().tasks[0].id === 5 && kid().tasks[0].t === '阅读<绘本>' && kid().tasks[0].p === 3,
      'Edit failed to preserve task identity or persist values');
    expect(cloneEntries() === before && q('#db').textContent.includes('旧名 +7'), 'Edit rewrote a snapshot');
    q('#nt1').value = '自己穿衣';
    q('#np1').value = '2';
    click('[data-a="at"]');
    await flush();
    expect(kid().tasks[1].p === 2 && kid().tasks[1].t === '自己穿衣', 'Add failed');
    click('[data-a="dt"][data-j="0"]');
    await flush();
    expect(kid().tasks.length === 1 && cloneEntries() === before, 'Delete damaged ledger');
    click('[data-a="no"][data-j="2"]');
    await flush();
    click('[data-a="ok"][data-j="0"]');
    await flush();
    expect(kid().e.map(e => e.s).join(',') === 'ok,ok,no', 'Wrong entry reviewed');
    expect(kid().e[0].t === '旧名' && kid().e[0].p === 7 && kid().e[1].p === 2, 'Review changed original award');
    expect(q('#childSummary1').textContent.includes('9') && q('#db').textContent.includes('暂无待审核任务'),
      'Balance or empty queue failed to refresh');
    click('[data-a="avatar-frame"][data-frame="sun"]');
    await flush();
    expect(kid().avatarFrame === 'sun', 'Avatar frame setting failed');
    click('[data-section="0"]');
    expect(!q(editor) && q('[data-nm="0"]'), 'Child data leaked across tabs');
    click('[data-section="gifts"]');
    expect(q('#npz') && !q(editor), 'Gift settings tab failed');
    report.textContent = 'PASS';
  } catch (error) {
    report.textContent = error.message;
  }
}
