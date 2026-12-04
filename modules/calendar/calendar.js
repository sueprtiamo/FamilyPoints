function fpCalendarProgress(kid, date) {
  let approved = 0, pending = 0, points = 0, pendingPoints = 0;
  const dailyTasks = new Set(kid.tasks.map(task => task.id));
  for (const entry of kid.e) {
    if (entry.d !== date) continue;
    if (entry.s === 'ok') points += entry.p;
    if (entry.s === 'wait') pendingPoints += entry.p;
    // Bonuses and removed tasks still affect points, but aren't daily tasks.
    if (!dailyTasks.delete(entry.tid)) continue;
    if (entry.s === 'ok') approved++;
    if (entry.s === 'wait') pending++;
  }
  return {approved, pending, points, pendingPoints, total: kid.tasks.length};
}

function fpCalendarTaskText(progress) {
  if (!progress.total) return '暂无任务';
  return '已通过 ' + progress.approved + '/' + progress.total;
}

function fpCalendarSummary(kid, index, today) {
  const progress = fpCalendarProgress(kid, today);
  const pending = progress.pending ? ' · ' + progress.pending + ' 项待审核' : '';
  return '<small class="fp-calendar-summary">今日' + fpCalendarTaskText(progress) + pending + '</small>' +
    '<button type="button" class="fp-calendar-quick" data-fp-calendar-kid="' + index +
    '" aria-label="' + esc(kid.name) + '，今日打卡">今日打卡</button>';
}

function fpCalendarCell(kid, index, date) {
  const progress = fpCalendarProgress(kid, date);
  const complete = progress.total > 0 && progress.approved === progress.total;
  const pending = progress.pending ? '<small>' + progress.pending + ' 项待审核</small>' : '';
  const points = progress.points ? (progress.points > 0 ? '+' : '') + progress.points + '分' : '';
  const held = progress.pendingPoints ? '待审 ' + progress.pendingPoints + '分' : '';
  const score = [points, held].filter(Boolean).join(' · ');
  const status = complete ? 'ok' : progress.pending ? 'fp-calendar-pending' : 'no';
  const label = [kid.name, date, fpCalendarTaskText(progress),
    progress.pending ? progress.pending + ' 项待审核' : '', score].filter(Boolean).join('，');
  return '<button type="button" class="fp-calendar-cell ' + status + '" data-k="' + index +
    '" data-d="' + date + '" aria-label="' + esc(label) + '">' + avatar(kid, complete) +
    '<small>' + fpCalendarTaskText(progress) + '</small>' + pending +
    (score ? '<em>' + score + '</em>' : '') + '</button>';
}

$('familyNames').addEventListener('click', function (event) {
  const button = event.target.closest('button[data-fp-calendar-kid]');
  if (button) fpCalendarOpen(ds(new Date()), S.kids[Number(button.dataset.fpCalendarKid)]);
});
