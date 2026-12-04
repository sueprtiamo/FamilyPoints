const bonusPictures = new Map([
  [-1, '🧹'], [-2, '🧮'], [-3, '🔤'],
  [-4, '⚽'], [-5, '📚'], [-6, '🤝']
]);

$('bBonus').onclick = function () {
  const choices = S.kids.map((kid, i) =>
    '<button type="button" data-a="bonus-kid" data-i="' + i + '">' +
    esc(kid.name) + '</button>'
  ).join('');
  modal('额外积分 · 选择宝宝', '<div class="fp-bonus-choices">' + choices + '</div>', false);
};

function bonusCard(kid, index, day, id, name) {
  const entry = ent(kid, day, id);
  const approved = entry && entry.s === 'ok';
  const retry = entry && entry.s === 'no';
  const pending = entry && !approved && !retry;
  const status = approved ? '已加 1 分' : pending ? '待家长审核' : retry ? '未通过 · 可以再试' : '未提交';
  const action = approved || pending ? '' :
    '<button type="button" data-a="submit-bonus" data-i="' + index + '" data-day="' + day +
    '" data-bonus="' + id + '" aria-label="' + esc(name) + '，' + (retry ? '重新提交' : '做完了，提交') + '">' +
    (retry ? '重新提交' : '做完了，提交') + '</button>';
  return '<li class="fp-bonus-card"><span class="fp-bonus-picture" aria-hidden="true">' +
    bonusPictures.get(id) + '</span><div><strong>' + esc(name) + '</strong><small>' +
    status + '</small></div>' + action + '</li>';
}

let bonusDayTimer;
function showBonusDay(index, feedback) {
  const kid = S.kids[index];
  if (!kid) return;
  const now = new Date();
  const day = ds(now);
  const cards = Array.from(bonusActivities, ([id, name]) => bonusCard(kid, index, day, id, name)).join('');
  const intro = '<div class="fp-bonus-heading"><span>今天 · ' + (now.getMonth() + 1) + '月' +
    now.getDate() + '日</span><button type="button" data-a="bonus-menu">换个宝宝</button></div>';
  modal(kid.name + '的额外积分', intro + '<p class="fp-bonus-note" role="status">' +
    esc(feedback || '每项每天 1 分，家长通过后就能拿到。') +
    '</p><ul class="fp-bonus-list" data-bonus-kid="' + index + '">' + cards + '</ul>', false);

  clearTimeout(bonusDayTimer);
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  bonusDayTimer = setTimeout(function () {
    if (dlg.open && $('db').querySelector('.fp-bonus-list[data-bonus-kid="' + index + '"]')) {
      showBonusDay(index);
    }
  }, midnight - now);
}

function submitBonus(id, index, shownDay) {
  const activity = bonusActivities.get(id);
  const kid = S.kids[index];
  if (!activity || !kid) return;
  const today = ds(new Date());
  if (shownDay !== today) {
    showBonusDay(index, '新的一天到了，看看今天做了什么吧！');
    return;
  }
  const entry = ent(kid, today, id);
  if (entry && entry.s !== 'no') return;
  if (entry) entry.s = 'wait';
  else kid.e.push({ d: today, tid: id, t: '额外积分：' + activity, p: 1, s: 'wait' });
  save();
  render();
  showBonusDay(index, '记下啦！「' + activity + '」已提交，等家长来看看。');
}
