$('bRank').onclick=function(){ /* fp-rank-dialog */
  const today = new Date();
  const month = ds(ym).slice(0, 7);
  const currentMonth = ds(today).slice(0, 7);
  const previousMonth = ds(new Date(ym.getFullYear(), ym.getMonth() - 1, 1)).slice(0, 7);
  const previousLastDay = new Date(ym.getFullYear(), ym.getMonth(), 0).getDate();
  const previousDay = month === currentMonth ? Math.min(today.getDate(), previousLastDay) : previousLastDay;
  const monthEnd = month === currentMonth ? ds(today) : month + '-31';
  const previousEnd = previousMonth + '-' + pad(previousDay);

  const children = S.kids.map(function (kid) {
    let earned = 0, previous = 0, lifetime = 0;
    for (const entry of kid.e || []) {
      if (!entry || !starEarned(entry) || entry.kind === 'redemption' ||
          entry.kind === 'star-adjustment' || typeof entry.d !== 'string') continue;
      const points = Number(entry.p);
      if (!Number.isFinite(points) || points <= 0 || entry.d > monthEnd) continue;
      lifetime += points;
      const entryMonth = entry.d.slice(0, 7);
      if (entryMonth === month) earned += points;
      if (entryMonth === previousMonth && entry.d <= previousEnd) previous += points;
    }
    return {name: esc(kid.name), earned, previous, lifetime};
  });

  const ordered = children.slice().sort((a, b) => b.earned - a.earned);
  let place = 0;
  const ranking = ordered.map(function (child, index) {
    const sameAsLast = index > 0 && child.earned === ordered[index - 1].earned;
    if (!sameAsLast) place = index + 1;
    const tied = sameAsLast || ordered[index + 1]?.earned === child.earned;
    return '<li class="fp-rank-row" data-place="' + place + '"><span class="fp-rank-place">' +
      (tied ? '并列' : '') + '第 ' + place + ' 名</span><b class="fp-rank-name">' + child.name +
      '</b><strong class="fp-rank-score">' + child.earned + ' 分</strong></li>';
  }).join('');

  function milestone(total) {
    if (total < 1) return '距离首个 1 分里程碑还差 ' + (1 - total) + ' 分';
    const steps = [1, 10, 50, 100];
    const reached = total >= 100 ? Math.floor(total / 100) * 100 : steps.filter(step => step <= total).pop();
    const next = steps.find(step => step > total) || reached + 100;
    return '已达到 ' + reached + ' 分里程碑，距 ' + next + ' 分还差 ' + (next - total) + ' 分';
  }

  function comparison(child) {
    if (month > currentMonth) return '该月尚未开始';
    const period = month === currentMonth ? '上月 1–' + previousDay + ' 日' : '上月';
    if (!child.previous && !child.earned) return '本期和' + period + '均无获分记录';
    if (!child.previous) return period + '无获分记录，本期已获 ' + child.earned + ' 分';
    const diff = child.earned - child.previous;
    return period + '获 ' + child.previous + ' 分，本期' +
      (diff === 0 ? '持平' : (diff > 0 ? '多 ' : '少 ') + Math.abs(diff) + ' 分');
  }

  const progress = children.map(child =>
    '<div class="fp-rank-child"><b class="fp-rank-name">' + child.name +
    '</b><p class="fp-rank-detail">' + comparison(child) +
    '</p><p class="fp-rank-detail">累计获得 ' + child.lifetime + ' 分 · ' +
    milestone(child.lifetime) + '</p></div>'
  ).join('');
  const empty = ordered.some(child => child.earned > 0) ? '' :
    '<p class="fp-rank-note">这个月还没有获分记录。</p>';
  modal('🏆 ' + month + ' 排行', '<p class="fp-rank-note">按任务和额外积分的获分排名，兑换消费不扣排行分。</p>' +
    '<ol class="fp-rank-list">' + ranking + '</ol>' + empty +
    '<h4>个人进步与成长里程碑</h4>' + progress, false);
};
