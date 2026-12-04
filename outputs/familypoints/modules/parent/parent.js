function fpParentTab(kid) {
  const count = kid.e.filter(entry => entry.s === 'wait').length;
  return count ? kid.name + ' · ' + count + ' 待审' : kid.name;
}

function fpParentOpen() {
  const hasPending = kid => kid && kid.e.some(entry => entry.s === 'wait');
  const first = S.kids.findIndex(hasPending);
  if (first >= 0 && !hasPending(S.kids[Number(parentSection)])) parentSection = String(first);
  settings();
  dlg.querySelector('form').scrollTop = 0;
}

function fpParentReviews(kid, i) {
  const queue = kid.e.map((entry, index) => ({entry, index}))
    .filter(item => item.entry.s === 'wait')
    .sort((a, b) => a.entry.d.localeCompare(b.entry.d) || a.index - b.index);
  const rows = queue.map(({entry, index}) => {
    const target = ' data-i="' + i + '" data-j="' + index + '"';
    return '<div class="rv fp-parent-row"><div><small>' + esc(entry.d) + '</small>' +
      '<span>' + esc(entry.t) + ' <b>' + (entry.p > 0 ? '+' : '') + esc(entry.p) +
      ' 分</b></span></div><span class="fp-parent-actions"><button type="button" data-a="ok"' +
      target + '>通过</button><button type="button" data-a="no"' + target + '>驳回</button></span></div>';
  });
  return '<h4>待审核' + (queue.length ? '（' + queue.length + '）' : '') + '</h4>' +
    (rows.join('') || '<p>暂无待审核任务</p>');
}

function fpParentTasks(kid, i) {
  return kid.tasks.map((task, j) => {
    const target = ' data-i="' + i + '" data-j="' + j + '"';
    return '<div class="rv fp-parent-row"><span>' + esc(task.t) + ' · ' + esc(task.p) +
      ' 分</span><span class="fp-parent-actions"><button type="button" data-a="fp-parent-edit"' +
      target + '>编辑</button><button type="button" data-a="dt"' + target + '>删除</button></span></div>';
  }).join('');
}

function fpParentReturn(i, j) {
  settings();
  const button = dlg.querySelector('[data-a="fp-parent-edit"][data-i="' + i + '"][data-j="' + j + '"]');
  if (button) button.focus();
}

function fpParentEdit(kid, i, j) {
  const task = kid && kid.tasks[j];
  if (!task) return;
  modal(kid.name + ' · 编辑每日任务',
    '<div class="fp-parent-editor"><label>任务名称<input id="fp-parent-name" type="text" maxlength="20" value="' +
    esc(task.t) + '"></label><label>任务积分<select id="fp-parent-points">' + opts() +
    '</select></label><p>修改后，新提交使用新名称和分值。已提交的记录保留原值。</p>' +
    '<p id="fp-parent-error" role="alert"></p><button type="button" data-a="fp-parent-back" data-i="' +
    i + '" data-j="' + j + '">取消编辑</button></div>', '保存任务', function () {
      const name = $('fp-parent-name').value.trim();
      if (!name) {
        $('fp-parent-error').textContent = '请填写任务名称';
        $('fp-parent-name').focus();
        return false;
      }
      task.t = name;
      task.p = Number(points.value);
      save();
      render();
      fpParentReturn(i, j);
      return false;
    });
  const points = $('fp-parent-points');
  // Existing tasks can carry a score outside the current add-task choices.
  if (!Array.from(points.options).some(option => Number(option.value) === task.p)) {
    points.add(new Option(task.p + '分', String(task.p)));
  }
  points.value = String(task.p);
  $('fp-parent-name').focus();
}
