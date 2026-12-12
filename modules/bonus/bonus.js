function kidBonus(kid) {
  return kid.bonus ?? Array.from(bonusActivities, ([id, name]) => ({id, name, points: 1}));
}

function bonusCard(kid, index, day, item) {
  const entry = ent(kid, day, item.id);
  const name = entry ? entry.t.replace(/^(额外积分|惩罚)[：:]/, '') : item.name;
  const points = entry?.p ?? item.points;
  const penalty = points < 0;
  const action = entry && starEarned(entry) ? '<small>' + (penalty ? '已扣星' : '已到账') + '</small>' :
    '<button type="button" data-a="submit-bonus" data-i="' + index + '" data-day="' + day +
    '" data-bonus="' + item.id + '">' + (penalty ? '扣星' : entry?.s === 'no' ? '重试' : '提交') + '</button>';
  return '<li class="fp-bonus-card"><div class="project-title"><span class="project-name" title="' +
    esc(name) + '"><strong>' + esc(name) +
    '</strong></span> <span class="task-points' + (penalty ? ' penalty-points' : '') + '">' +
    (penalty ? '' : '+') + esc(points) + '分</span></div>' + action + '</li>';
}

let bonusDayTimer;
let bonusChild = 0;
function showBonusDay() {
  const now = new Date();
  const day = ds(now);
  const kid = S.kids[bonusChild];
  const tabs = S.kids.map((child, index) =>
    '<button type="button" data-a="bonus-child" data-i="' + index +
    '" aria-pressed="' + (index === bonusChild) + '">' + esc(child.name) + '</button>').join('');
  const cards = kidBonus(kid).map(item => bonusCard(kid, bonusChild, day, item)).join('');
  const penalties = (kid.penalties ?? []).map(item => bonusCard(kid, bonusChild, day, item)).join('');
  modal('额外积分', '<div class="bonus-page"><div class="parent-buttons parent-child-tabs child-picker" role="group" aria-label="选择宝宝">' +
    tabs + '</div>' + (cards ? '<ul class="fp-bonus-list">' + cards + '</ul>' : '<p>暂无额外积分</p>') +
    (penalties ? '<h5>惩罚</h5><ul class="fp-bonus-list penalty-list">' + penalties + '</ul>' : '') +
    '</div>', false);
  clearTimeout(bonusDayTimer);
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  bonusDayTimer = setTimeout(() => {
    if (dlg.open && $('db').querySelector('.bonus-page')) showBonusDay();
  }, midnight - now);
}
$('bBonus').onclick = () => {
  bonusChild = selectedChild;
  showBonusDay();
};

function selectBonusChild(index) {
  if (!S.kids[index]) return;
  bonusChild = index;
  showBonusDay();
  dlg.querySelector('[data-a="bonus-child"][data-i="' + index + '"]')?.focus();
}

function submitBonus(id, index, shownDay, confirmed = false) {
  if (!ready || blocked) return;
  const kid = S.kids[index];
  const item = kid && [...kidBonus(kid), ...(kid.penalties ?? [])].find(task => task.id === id);
  if (!item) return;
  const today = ds(new Date());
  if (shownDay !== today) return showBonusDay();
  const entry = ent(kid, today, id);
  if (entry && starEarned(entry)) return;
  const points = entry?.p ?? item.points;
  if (points < 0 && !confirmed) {
    modal('确认扣星', '<p>给「' + esc(kid.name) + '」记录「' + esc(item.name) + '」，扣除 ' +
      Math.abs(points) + ' 星？</p><button type="button" data-a="bonus-menu">取消</button>', '确认扣星', () => {
      submitBonus(id, index, shownDay, true);
      return false;
    });
    return;
  }
  const credit = {s: 'ok', creditedOn: starDate()};
  if (entry) Object.assign(entry, credit);
  else kid.e.push({d: today, tid: id, t: (points < 0 ? '惩罚：' : '额外积分：') + item.name, p: points, ...credit});
  if (typeof recordLog === 'function') {
    recordLog(points < 0 ? '惩罚' : '额外积分', (points < 0 ? '记录「' : '完成「') + item.name + '」', kid.name, points);
  }
  save();
  render();
  closeFeaturePanel();
}

function bonusSettings(kid, index, penalty = false) {
  const row = (item, position) => {
    const key = (penalty ? 'penalty-' : 'bonus-') + index + '-' + position;
    const target = ' data-a="bonus-edit" data-i="' + index + '" data-j="' + position + '" data-penalty="' + penalty + '"';
    const title = position < 0 ? (penalty ? '＋ 添加惩罚项目' : '＋ 添加额外积分项目') :
      '<span class="project-title"><span class="project-name" title="' + esc(item.name) + '">' +
      esc(item.name) + '</span> <strong class="task-points">' + (penalty ? '' : '+') + item.points + '分</strong></span>';
    return '<details name="parent-bonus" class="parent-add"><summary>' + title +
      '</summary><div class="rv bonus-edit-row"><input id="' + key + '-name" type="text" maxlength="30" ' +
      'aria-label="项目名称" placeholder="项目名称" value="' + esc(item.name) + '">' +
      '<input id="' + key + '-points" type="number" required aria-label="' + (penalty ? '负积分' : '积分') +
      '" min="' + (penalty ? '-999' : '1') + '" max="' + (penalty ? '-1' : '999') + '" value="' + item.points + '">' +
      '<button type="button"' + target + ' data-mode="save">' + (position < 0 ? '添加' : '保存') + '</button>' +
      (position < 0 ? '' : '<button type="button"' + target + ' data-mode="remove">删除</button>') + '</div></details>';
  };
  return sortableProjects(penalty ? 'penalties' : 'bonus',
    penalty ? kid.penalties ?? [] : kidBonus(kid), item => item.name, row) +
    row({name: '', points: penalty ? -1 : 1}, -1);
}

function editBonus(kid, index, position, mode, penalty) {
  if (!ready || blocked || !kid || parentSection !== String(index)) return;
  const keyName = penalty ? 'penalties' : 'bonus';
  const items = (penalty ? kid.penalties ?? [] : kidBonus(kid)).slice();
  if (position !== -1 && !items[position]) return;
  if (mode === 'remove') {
    if (position < 0) return;
    const removedName = items[position].name;
    return confirmParentDelete(removedName, () => {
      items.splice(position, 1);
      kid[keyName] = items;
      if (typeof recordLog === 'function') {
        recordLog('设置', '删除' + (penalty ? '惩罚' : '额外积分') + '「' + removedName + '」', kid.name);
      }
    });
  } else {
    const key = (penalty ? 'penalty-' : 'bonus-') + index + '-' + position;
    const nameInput = $(key + '-name');
    const pointsInput = $(key + '-points');
    const name = nameInput.value.trim();
    const points = Number(pointsInput.value);
    if (!name) return nameInput.focus();
    if (!pointsInput.reportValidity()) return;
    if (position < 0) {
      const lowest = [...kidBonus(kid), ...(kid.penalties ?? []), ...kid.e.map(entry => ({id: entry.tid}))]
        .reduce((id, item) => Math.min(id, item.id), -6);
      const id = lowest === -9999 ? -10001 : lowest - 1;
      items.push({id, name, points});
    } else items[position] = {...items[position], name, points};
  }
  kid[keyName] = items;
  save();
  refreshParentSettings(window.scrollY, (penalty ? 'penalty-' : 'bonus-') + index + '-' + position + '-name');
}
