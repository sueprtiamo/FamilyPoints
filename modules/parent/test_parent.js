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
    expect(!q('[data-section="reviews"]'), 'Review tab should be removed');
    click('[data-section="1"]');
    expect(!q('[data-nm]') && !q('.bonus-edit-row'), 'Daily settings include other sections');
    click('[data-section="profile"]');
    click('[data-a="profile-child"][data-i="1"]');
    expect(q('.frame-flower') && !q('#npz'), 'Child profile lost its frame or mixed with gifts');
    click('[data-section="1"]');
    click('[data-view="daily"]');
    const form = q('#dlg form');
    expect(form.scrollWidth <= form.clientWidth + 1, 'Parent controls overflow horizontally');
    const name = q('.project-name');
    const nameHeight = name.offsetHeight;
    name.textContent = '这是用来检查紧凑布局的很长很长的每日任务名称';
    expect(name.offsetHeight === nameHeight && name.scrollWidth >= name.clientWidth,
      'Long project names should stay on one line');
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
    expect(q('#dlg').open && q(editor), 'Save did not stay in daily settings');
    expect(cloneEntries() === before, 'Edit rewrote a snapshot');
    click('.parent-add summary');
    q('#nt1').value = '自己穿衣';
    q('#np1').value = '2';
    click('[data-a="at"]');
    await flush();
    expect(kid().tasks[1].p === 2 && kid().tasks[1].t === '自己穿衣', 'Add failed');
    click('[data-a="dt"][data-j="0"]');
    expect(q('#parentDeleteDialog').matches(':modal') && q('#dlg').open,
      'Delete confirmation is not over the current settings');
    expect(kid().tasks.length === 2, 'Deletion took effect before confirmation');
    click('[data-a="parent-delete-cancel"]');
    expect(kid().tasks.length === 2, 'Cancel removed a task');
    click('[data-a="dt"][data-j="0"]');
    click('#parentDeleteConfirm');
    await flush();
    expect(kid().tasks.length === 1 && cloneEntries() === before, 'Delete damaged ledger');
    expect(q('#dlg').open && !q('#parentDeleteDialog').open, 'Delete did not return to settings');
    click('[data-section="profile"]');
    click('[data-a="avatar-frame"][data-frame="sun"]');
    await flush();
    expect(kid().avatarFrame === 'sun', 'Avatar frame setting failed');
    click('[data-a="profile-child"][data-i="0"]');
    expect(!q(editor) && q('[data-nm="0"]'), 'Child data leaked across tabs');
    click('[data-section="0"]');
    click('[data-view="gifts"]');
    expect(q('#npz') && !q(editor), 'Gift settings tab failed');
    report.textContent = 'PASS';
  } catch (error) {
    report.textContent = error.message;
  }
}
