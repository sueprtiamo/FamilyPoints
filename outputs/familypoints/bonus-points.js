const bonusActivities = new Map([
  [-1, '做家务'], [-2, '做计算'], [-3, '做英语'],
  [-4, '做运动'], [-5, '百词斩'], [-6, '小帮手']
]);

$('bBonus').onclick = function () {
  const buttons = Array.from(bonusActivities, ([id, name]) =>
    '<button type="button" data-a="bonus-activity" data-bonus="' + id + '">' + name + '</button>'
  ).join('');
  modal('额外积分', '<div class="parent-buttons">' + buttons +
    '</div><p>每项 1 分，家长审核通过后计入积分。</p>', false);
};

function chooseBonusChild(id) {
  const activity = bonusActivities.get(id);
  if (!activity) return;
  const today = ds(new Date());
  const buttons = S.kids.map((kid, index) => {
    const entry = ent(kid, today, id);
    const submitted = entry && entry.s !== 'no';
    return '<button type="button" data-a="submit-bonus" data-bonus="' + id + '" data-i="' + index +
      '"' + (submitted ? ' disabled' : '') + '>' + esc(kid.name) +
      (submitted ? (entry.s === 'ok' ? ' · 已加分' : ' · 待审核') : '') + '</button>';
  }).join('');
  modal(activity + ' · 选择宝宝', '<div class="parent-buttons">' + buttons +
    '</div><p>每位宝宝每天每项可获 1 分。</p>', false);
}

function submitBonus(id, kid) {
  const activity = bonusActivities.get(id);
  if (!activity || !kid) return;
  const today = ds(new Date());
  const entry = ent(kid, today, id);
  if (entry && entry.s !== 'no') return;
  if (entry) entry.s = 'wait';
  else kid.e.push({ d: today, tid: id, t: '额外积分：' + activity, p: 1, s: 'wait' });
  save();
  render();
  modal('已提交审核', '<p>' + esc(kid.name) + '的「' + activity +
    '」已提交，家长通过后加 1 分。</p><div class="parent-buttons">' +
    '<button type="button" data-a="bonus-menu">返回额外积分</button></div>', false);
}
