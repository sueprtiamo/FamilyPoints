let selectedDay = ds(new Date());

function render() {
  const year = ym.getFullYear();
  const month = ym.getMonth();
  const today = ds(new Date());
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

  const date = new Date(selectedDay + 'T00:00:00');
  $('selectedDate').textContent = (date.getMonth() + 1) + '月' + date.getDate() + '日的任务';
  $('dailyTasks').innerHTML = S.kids.map((kid, index) => {
    const pending = kid.tasks.filter(task => ent(kid, selectedDay, task.id)?.s === 'wait').length;
    $('childSummary' + index).innerHTML = '<div class="point-profile">' + avatar(kid, true) +
      '<b>' + esc(kid.name) + '</b></div><strong>⭐ ' + bal(kid) + '</strong>' +
      (pending ? '<small>' + pending + ' 项待审核</small>' : '');
    const tasks = kid.tasks.map(task => {
      const entry = ent(kid, selectedDay, task.id);
      const status = {ok: '已通过', wait: '待审核', no: '可重新提交'}[entry?.s] || '';
      return '<label class="task-line"><input type="checkbox" data-child="' + index +
        '" data-tid="' + task.id + '"' + (entry && entry.s !== 'no' ? ' checked' : '') +
        (entry?.s === 'ok' || selectedDay > today ? ' disabled' : '') + '><span>' +
        esc((entry || task).t) + '<small>+' + esc((entry || task).p) + '分' +
        (status ? ' · ' + status : '') + '</small></span></label>';
    }).join('');
    return '<section class="task-column"><h3>' + esc(kid.name) + '</h3>' +
      (tasks || '<p>还没有每日任务</p>') + '</section>';
  }).join('');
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
$('cards').onclick = event => {
  const day = event.target.closest('button[data-day]')?.dataset.day;
  if (!day) return;
  selectDay(day);
  $('cards').querySelector('[aria-pressed="true"]').focus();
};
$('dailyTasks').onchange = event => {
  const checkbox = event.target;
  if (!ready || blocked || checkbox.disabled || selectedDay > ds(new Date())) return;
  const kid = S.kids[Number(checkbox.dataset.child)];
  const id = Number(checkbox.dataset.tid);
  const task = kid?.tasks.find(item => item.id === id);
  if (!task) return;
  const entry = ent(kid, selectedDay, id);
  if (entry?.s === 'ok') return;
  if (checkbox.checked) {
    if (entry) entry.s = 'wait';
    else kid.e.push({d: selectedDay, tid: id, t: task.t, p: task.p, s: 'wait'});
  } else if (entry?.s === 'wait') {
    kid.e.splice(kid.e.indexOf(entry), 1);
  } else return;
  save();
  render();
  $('dailyTasks').querySelector('[data-child="' + checkbox.dataset.child +
    '"][data-tid="' + id + '"]').focus();
};
