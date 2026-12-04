const avatarFrames = [
  { id: 'plain', icon: '', label: '默认' },
  { id: 'sun', icon: '☀️', label: '太阳' },
  { id: 'flower', icon: '🌸', label: '小花' },
  { id: 'candy', icon: '🍭', label: '棒棒糖' },
  { id: 'star', icon: '⭐', label: '星星' },
  { id: 'rainbow', icon: '🌈', label: '彩虹' }
];
let parentSection = '0';

function selectedFrame(kid) {
  return avatarFrames.find(frame => frame.id === kid.avatarFrame) || avatarFrames[0];
}

function avatar(kid, happy) {
  const frame = selectedFrame(kid);
  const picture = kid.img ? '<img class="ph" alt="" src="' + esc(kid.img) + '">' : face(happy);
  return '<div class="m frame-' + frame.id + '">' + picture +
    (frame.icon ? '<span class="frame-charm" aria-hidden="true">' + frame.icon + '</span>' : '') +
    '</div>';
}

function settings() {
  const sections = S.kids.map((kid, i) => [String(i), kid.name]);
  sections.push(['gifts', '🎁 礼物']);
  const tabs = sections.map(([id, name]) =>
    '<button type="button" data-a="parent-section" data-section="' + id +
    '" aria-pressed="' + (id === parentSection) + '">' + esc(name) + '</button>'
  ).join('');
  const body = parentSection === 'gifts' ? giftSettings() : childSettings(Number(parentSection));
  const form = dlg.querySelector('form');
  const scroll = form.scrollTop;
  modal('⚙️ 家长设置', '<div class="parent-buttons" role="group" aria-label="设置分类">' + tabs + '</div>' + body, false);
  form.scrollTop = scroll;
}

function childSettings(i) {
  const kid = S.kids[i];
  const reset = kid.img ? ' <button type="button" data-a="rmimg" data-i="' + i + '">用默认</button>' : '';
  const frames = avatarFrames.map(frame =>
    '<button type="button" data-a="avatar-frame" data-i="' + i + '" data-frame="' + frame.id +
    '" aria-pressed="' + (frame.id === selectedFrame(kid).id) + '">' +
    (frame.icon ? '<span aria-hidden="true">' + frame.icon + '</span> ' : '') + frame.label + '</button>'
  ).join('');
  const reviews = kid.e.map((entry, j) => entry.s === 'wait' ?
    '<div class="rv"><span>' + esc(entry.d.slice(5)) + ' ' + esc(entry.t) + ' <b>+' + entry.p +
    '</b></span><span><button type="button" data-a="ok" data-i="' + i + '" data-j="' + j +
    '">通过</button> <button type="button" data-a="no" data-i="' + i + '" data-j="' + j +
    '">驳回</button></span></div>' : '').join('');
  const tasks = kid.tasks.map((task, j) =>
    '<div class="rv"><span>' + esc(task.t) + ' · ' + task.p +
    '分</span><button type="button" data-a="dt" data-i="' + i + '" data-j="' + j +
    '">删除</button></div>'
  ).join('');
  return '<div class="rv parent-profile"><div class="parent-identity">' + avatar(kid, true) +
    '<input type="text" aria-label="宝宝名字" data-nm="' + i + '" value="' + esc(kid.name) +
    '" maxlength="8" style="width:7em"></div><span><label class="fl">上传头像<input type="file" accept="image/*" data-up="' +
    i + '" hidden></label>' + reset + '</span></div><h4>头像边框</h4>' +
    '<div class="parent-buttons" role="group" aria-label="头像边框">' + frames + '</div>' +
    '<h4>待审核</h4>' + (reviews || '<p>暂无待审核任务</p>') +
    '<h4>每日任务</h4>' + tasks + '<div class="rv"><input type="text" id="nt' + i +
    '" placeholder="添加每天要做的事" maxlength="20" style="flex:1;min-width:8em"><select id="np' +
    i + '" aria-label="任务积分">' + opts() + '</select><button type="button" data-a="at" data-i="' +
    i + '">添加</button></div>';
}
