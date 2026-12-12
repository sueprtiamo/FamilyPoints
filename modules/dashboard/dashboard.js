let selectedDay = ds(new Date());
let selectedChild = 0;
let renderedToday = selectedDay;
let renderedStarDate = starDate();
let panelTrigger;
let logFilter = 'all';
let logExpanded = false;

function recordLog(type, text, child = '', delta = null, target = S) {
  if (!target) return;
  if (!Array.isArray(target.logs)) target.logs = [];
  target.logs.unshift({
    at: new Date().toISOString(),
    type,
    text,
    child,
    delta: typeof delta === 'number' && !Number.isNaN(delta) ? delta : null
  });
  if (target.logs.length > 100) target.logs.length = 100;
}

function formatLogTime(value) {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.slice(5);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(5, 16);
  const bj = beijingDate(date).toISOString();
  return bj.slice(5, 10) + ' ' + bj.slice(11, 16);
}

function fallbackLogs() {
  const items = [];
  S.kids.forEach(kid => {
    (kid.e || []).forEach((entry, order) => {
      if (!starEarned(entry)) return;
      let type = '打卡';
      let text = entry.t || '每日任务';
      if (entry.kind === 'redemption') {
        type = '兑换';
        text = '兑换「' + (entry.gift || entry.t.replace(/^兑换[：:]/, '')) + '」';
      } else if (entry.kind === 'star-adjustment') {
        type = '家长调整';
        text = entry.p >= 0 ? '家长手动加星' : '家长手动减星';
      } else if (/^惩罚[：:]/.test(text) || entry.p < 0) {
        type = '惩罚';
        text = text.replace(/^惩罚[：:]/, '');
      } else if (/^额外积分[：:]/.test(text) || entry.tid < 0) {
        type = '额外积分';
        text = text.replace(/^额外积分[：:]/, '');
      }
      items.push({
        at: entry.redeemedAt || entry.d || '',
        order,
        type,
        text,
        child: kid.name,
        delta: entry.p
      });
    });
  });
  return items.sort((a, b) => String(b.at).localeCompare(String(a.at)) || b.order - a.order).slice(0, 30);
}

function activityLogHtml() {
  const source = Array.isArray(S.logs) && S.logs.length ? S.logs : fallbackLogs();
  const filterName = logFilter === 'all' ? '' : S.kids[Number(logFilter)]?.name;
  const filtered = filterName ? source.filter(item => item.child === filterName) : source;
  const limit = logExpanded ? 50 : 10;
  const shown = filtered.slice(0, limit);
  const filters = '<button type="button" data-log-filter="all" aria-pressed="' + (logFilter === 'all') + '">全部</button>' +
    S.kids.map((kid, index) => '<button type="button" data-log-filter="' + index +
      '" aria-pressed="' + (logFilter === String(index)) + '">' + esc(kid.name) + '</button>').join('');
  const rows = shown.map(item => {
    const childPrefix = item.child ? esc(item.child) + ' · ' : '';
    const deltaHtml = typeof item.delta === 'number' && item.delta !== 0
      ? '<span class="log-delta ' + (item.delta > 0 ? 'pos' : 'neg') + '">' +
        (item.delta > 0 ? '+' : '') + esc(item.delta) + '⭐</span>'
      : '';
    return '<li class="log-item"><span class="log-time">' + esc(formatLogTime(item.at)) +
      '</span><span class="log-tag">' + esc(item.type) + '</span><span class="log-text" title="' +
      esc((item.child ? item.child + ' · ' : '') + item.text) + '">' + childPrefix +
      esc(item.text) + '</span>' + deltaHtml + '</li>';
  }).join('');
  const more = filtered.length > 10
    ? '<button type="button" class="log-more" data-log-toggle="1">' +
      (logExpanded ? '收起日志' : '查看更多（共 ' + filtered.length + ' 条）') + '</button>'
    : '';
  return '<div class="parent-log-panel"><div class="log-header"><div class="log-filters" role="group" aria-label="筛选操作日志">' +
    filters + '</div></div>' +
    (rows ? '<ul class="log-list">' + rows + '</ul>' + more : '<p class="log-empty">暂无操作记录</p>') + '</div>';
}

function beijingDate(now = new Date()) {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000);
}

function starDate(now) {
  return beijingDate(now).toISOString().slice(0, 10);
}

function starWeek() {
  const date = beijingDate();
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}

function starEarned(entry) {
  // Older submissions count on their original date without rewriting saved records.
  return entry.s === 'ok' || entry.s === 'wait';
}

function starEntryDate(entry) {
  return entry.creditedOn ?? (entry.redeemedAt ? starDate(new Date(entry.redeemedAt)) : entry.d);
}

function bal(kid) {
  const monday = starWeek();
  const balance = kid.e.reduce((total, entry) => {
    return starEarned(entry) && starEntryDate(entry) >= monday ? total + entry.p : total;
  }, 0);
  return Math.max(0, balance);
}

function canUncheckTask(kid, entry) {
  return (entry.directTask || entry.s === 'wait') &&
    (starEntryDate(entry) < starWeek() || bal(kid) >= entry.p);
}

function setLocked(locked) {
  $('planner').inert = locked;
  $('featureNav').inert = locked;
}

function openFeaturePanel(auth) {
  panelTrigger = document.activeElement;
  dlg.classList.toggle('auth-panel', auth);
  if (auth) {
    dlg.showModal();
    return;
  }
  $('planner').hidden = true;
  dlg.show();
  $('dt').focus?.();
}

function closeFeaturePanel() {
  if (!dlg.open) return;
  dlg.close();
  restorePlanner();
}

function restorePlanner() {
  if (dlg.open || !$('planner').hidden) return;
  $('planner').hidden = false;
  panelTrigger?.focus?.();
}

dlg.addEventListener('close', restorePlanner);
dlg.addEventListener('cancel', event => {
  if (!ready) event.preventDefault();
});
dlg.addEventListener('keydown', event => {
  if (event.key === 'Escape' && ready && !$('dcancel').disabled) closeFeaturePanel();
});
$('featureNav').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button && dlg.open && !dlg.classList.contains('auth-panel')) {
    panelTrigger = button;
    $('dt').focus();
  }
});

function render() {
  const year = ym.getFullYear();
  const month = ym.getMonth();
  const today = ds(new Date());
  renderedToday = today;
  renderedStarDate = starDate();
  const first = new Date(year, month, 1);
  const count = new Date(year, month + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  $('mt').textContent = (month + 1) + '月';
  $('cards').innerHTML = '<span aria-hidden="true"></span>'.repeat(offset) +
    Array.from({length: count}, (_, index) => {
      const day = ds(new Date(year, month, index + 1));
      return '<button type="button" data-day="' + day + '" aria-label="' + day +
        '" aria-pressed="' + (day === selectedDay) + '"' +
        (day === today ? ' aria-current="date"' : '') + '>' + (index + 1) + '</button>';
    }).join('');

  S.kids.forEach((kid, index) => {
    const summary = $('childSummary' + index);
    summary.setAttribute('aria-pressed', String(index === selectedChild));
    summary.innerHTML = '<span class="point-profile">' + avatar(kid, true, 'span') +
      '<b>' + esc(kid.name) + '</b></span><strong>⭐ ' + bal(kid) + '</strong>';
  });
  const kid = S.kids[selectedChild];
  const tasks = kid.tasks.map(task => {
      const entry = ent(kid, selectedDay, task.id);
      const name = esc((entry || task).t);
      const checked = entry && starEarned(entry);
      const status = checked ? '已打卡' : '';
      return '<label class="task-line"><input type="checkbox" data-child="' + selectedChild +
        '" data-tid="' + task.id + '"' + (checked ? ' checked' : '') +
        ((checked && !canUncheckTask(kid, entry)) || selectedDay > today ? ' disabled' : '') +
        '><span class="project-title"><span class="project-name" title="' + name + '">' + name +
        '</span> <strong class="task-points">+' + esc((entry || task).p) + '分</strong></span>' +
        (status ? '<small class="task-status">' + status + '</small>' : '') + '</label>';
    }).join('');
  $('dailyTasks').innerHTML = '<section class="task-column"><h3>' + esc(kid.name) + '</h3>' +
      (tasks || '<p>还没有每日任务</p>') + '</section>';
}

function selectDay(day) {
  selectedDay = day;
  const date = new Date(day + 'T00:00:00');
  ym.setFullYear(date.getFullYear(), date.getMonth(), 1);
  render();
}

function changeMonth(step) {
  const date = new Date(ym.getFullYear(), ym.getMonth() + step, 1);
  const today = ds(new Date());
  const first = ds(date);
  selectDay(today.slice(0, 7) === first.slice(0, 7) ? today : first);
}

$('prev').onclick = () => changeMonth(-1);
$('next').onclick = () => changeMonth(1);
$('goToday').onclick = () => selectDay(ds(new Date()));
$('familyNames').onclick = event => {
  const button = event.target.closest('button[data-child]');
  if (!button) return;
  selectedChild = Number(button.dataset.child);
  render();
};
setInterval(() => {
  const today = ds(new Date());
  if (!ready || (renderedToday === today && renderedStarDate === starDate())) return;
  if (selectedDay === renderedToday && selectedDay !== today) selectDay(today);
  else render();
}, 1000);
$('cards').onclick = event => {
  const day = event.target.closest('button[data-day]')?.dataset.day;
  if (!day) return;
  selectDay(day);
  $('cards').querySelector('[aria-pressed="true"]').focus();
};
$('dailyTasks').onchange = event => {
  const checkbox = event.target;
  const today = ds(new Date());
  if (!ready || blocked || checkbox.disabled || selectedDay > today) return;
  const kid = S.kids[Number(checkbox.dataset.child)];
  const id = Number(checkbox.dataset.tid);
  const task = kid?.tasks.find(item => item.id === id);
  if (!task) return;
  const entry = ent(kid, selectedDay, id);
  if (checkbox.checked) {
    if (entry && starEarned(entry)) return;
    const credit = {s: 'ok', creditedOn: selectedDay, directTask: true};
    if (entry) Object.assign(entry, credit);
    else kid.e.push({d: selectedDay, tid: id, t: task.t, p: task.p, ...credit});
    recordLog('打卡', '完成「' + (entry || task).t + '」（' + selectedDay + '）', kid.name, (entry || task).p);
  } else if (entry && starEarned(entry) && canUncheckTask(kid, entry)) {
    kid.e.splice(kid.e.indexOf(entry), 1);
    recordLog('取消打卡', '取消「' + entry.t + '」（' + selectedDay + '）', kid.name, -entry.p);
  } else {
    render();
    return;
  }
  save();
  render();
  $('dailyTasks').querySelector('[data-child="' + checkbox.dataset.child +
    '"][data-tid="' + id + '"]').focus();
};
