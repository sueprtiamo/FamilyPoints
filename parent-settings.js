const avatarFrames = [
  { id: 'plain', icon: '', label: '默认' },
  { id: 'sun', icon: '☀️', label: '太阳' },
  { id: 'flower', icon: '🌸', label: '小花' },
  { id: 'candy', icon: '🍭', label: '棒棒糖' },
  { id: 'star', icon: '⭐', label: '星星' },
  { id: 'rainbow', icon: '🌈', label: '彩虹' }
];
let parentSection = '0';
let parentChildView = 'daily';
let parentProfileChild = 0;
const parentChildViews = {daily: '每日任务', bonus: '额外积分', penalties: '惩罚', gifts: '礼物'};

function selectedFrame(kid) {
  return avatarFrames.find(frame => frame.id === kid.avatarFrame) || avatarFrames[0];
}

function avatar(kid, happy, tag = 'div') {
  const frame = selectedFrame(kid);
  const picture = kid.img ? '<span class="avatar-crop" style="' + avatarPositionStyle(avatarPosition(kid)) +
    '"><img class="ph" alt="" src="' + esc(kid.img) + '"></span>' : face(happy);
  return '<' + tag + ' class="m frame-' + frame.id + '">' + picture +
    (frame.icon ? '<span class="frame-charm" aria-hidden="true">' + frame.icon + '</span>' : '') +
    '</' + tag + '>';
}

function avatarPosition(kid) {
  const position = kid.avatarPosition ?? {};
  const bound = (value, fallback, min, max) =>
    Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
  return {
    x: bound(position.x, 50, 0, 100),
    y: bound(position.y, 50, 0, 100),
    zoom: bound(position.zoom, 100, 100, 200)
  };
}

function avatarPositionStyle({x, y, zoom}) {
  return '--avatar-x:' + x + '%;--avatar-y:' + y + '%;--avatar-zoom:' + zoom / 100;
}

function settings() {
  const sections = S.kids.map((kid, i) => [String(i), kid.name]);
  sections.push(['profile', '名字和头像'], ['logs', '操作日志']);
  const tabs = sections.map(([id, name]) =>
    '<button type="button" data-a="parent-section" data-section="' + id +
    '" aria-pressed="' + (id === parentSection) + '">' + esc(name) + '</button>'
  ).join('');
  const body = parentSection === 'profile' ? familyProfiles() :
    parentSection === 'logs' ? (typeof activityLogHtml === 'function' ? activityLogHtml() : '<p class="log-empty">暂无操作记录</p>') :
    childSettings(Number(parentSection));
  const form = dlg.querySelector('form');
  const scroll = form.scrollTop;
  modal('家长设置', '<div class="parent-buttons parent-tabs" role="group" aria-label="设置分类">' +
    tabs + '</div><div class="parent-content">' + body + '</div>', '完成');
  form.scrollTop = scroll;
}

function childSettings(i) {
  const kid = S.kids[i];
  const tabs = Object.entries(parentChildViews).map(([view, label]) =>
    '<button type="button" data-a="parent-view" data-view="' + view +
    '" aria-pressed="' + (parentChildView === view) + '">' + label + '</button>'
  ).join('');
  const contents = {
    daily: () => dailyTaskSettings(kid, i),
    bonus: () => bonusSettings(kid, i),
    penalties: () => bonusSettings(kid, i, true),
    gifts: () => giftSettings(kid, i)
  };
  return fpParentStars(kid, i) + '<div class="parent-buttons parent-child-tabs" role="group" aria-label="宝宝设置">' +
    tabs + '</div>' + contents[parentChildView]();
}

function giftsFor(kid) {
  return kid.gifts ?? S.prizes.map(name => ({name, price: S.cost}));
}

function giftSettings(kid, childIndex) {
  const row = (gift, index) => {
    const adding = index < 0;
    const key = 'gift-' + index;
    const target = ' data-i="' + childIndex + '" data-j="' + index + '"';
    return '<details name="parent-gift" class="parent-add"><summary>' +
      (adding ? '＋ 添加礼物' : '<span class="project-title"><span class="project-name" title="' +
        esc(gift.name) + '">' + esc(gift.name) + '</span>' +
        ' <strong class="task-points">' + esc(gift.price) + ' 星</strong></span>') +
      '</summary><div class="rv bonus-edit-row"><input id="' + (adding ? 'npz' : key + '-name') +
      '" type="text" maxlength="100" aria-label="礼物名称" placeholder="礼物名称" value="' + esc(gift.name) +
      '"><input id="' + key + '-price" type="number" required min="1" max="999" step="any" aria-label="兑换星数" value="' +
      esc(gift.price) + '"><button type="button" data-a="gift-save"' + target + '>' +
      (adding ? '添加' : '保存') + '</button>' +
      (adding ? '' : '<button type="button" data-a="gift-remove"' + target + '>删除</button>') +
      '</div></details>';
  };
  return sortableProjects('gifts', giftsFor(kid), item => item.name, row) +
    row({name: '', price: S.cost}, -1);
}

function editGift(kid, index, action) {
  if (!ready || blocked || parentChildView !== 'gifts' || kid !== S.kids[Number(parentSection)]) return;
  const gifts = giftsFor(kid).slice();
  if (index !== -1 && !gifts[index]) return;
  if (action === 'gift-remove') {
    if (index < 0) return;
    return confirmParentDelete(gifts[index].name, () => {
      gifts.splice(index, 1);
      kid.gifts = gifts;
    });
  } else {
    const nameInput = $(index < 0 ? 'npz' : 'gift-' + index + '-name');
    const priceInput = $('gift-' + index + '-price');
    const name = nameInput.value.trim();
    const price = Number(priceInput.value);
    if (!name) return nameInput.focus();
    if (!Number.isFinite(price) || price < 1 || price > 999) {
      priceInput.focus();
      return priceInput.reportValidity();
    }
    if (index < 0) gifts.push({name, price});
    else gifts[index] = {name, price};
  }
  kid.gifts = gifts;
  save();
  refreshParentSettings(window.scrollY, index < 0 ? 'npz' : 'gift-' + index + '-name');
}

function dailyTaskSettings(kid, i) {
  const tasks = fpParentTasks(kid, i);
  return (tasks || '<p class="parent-empty">还没有每日任务</p>') +
    '<details class="parent-add"><summary>＋ 添加每日任务</summary><div class="rv fp-parent-add">' +
    '<input type="text" id="nt' + i + '" aria-label="任务名称" placeholder="任务名称" maxlength="20">' +
    '<select id="np' + i + '" aria-label="任务积分">' + opts() + '</select>' +
    '<button type="button" data-a="at" data-i="' + i + '">添加</button></div></details>';
}

function familyProfiles() {
  const tabs = S.kids.map((kid, i) => '<button type="button" data-a="profile-child" data-i="' +
    i + '" aria-pressed="' + (i === parentProfileChild) + '">' + esc(kid.name) + '</button>').join('');
  return '<div class="parent-buttons parent-child-tabs child-picker" role="group" aria-label="选择宝宝">' +
    tabs + '</div>' + profileSettings(S.kids[parentProfileChild], parentProfileChild);
}

function profileSettings(kid, i) {
  const photoActions = kid.img ?
    ' <button type="button" data-a="avatar-position" data-i="' + i + '">调整位置</button>' +
    ' <button type="button" data-a="rmimg" data-i="' + i + '">用默认</button>' : '';
  const frames = avatarFrames.map(frame =>
    '<button type="button" data-a="avatar-frame" data-i="' + i + '" data-frame="' + frame.id +
    '" aria-pressed="' + (frame.id === selectedFrame(kid).id) + '">' +
    (frame.icon ? '<span aria-hidden="true">' + frame.icon + '</span> ' : '') + frame.label + '</button>'
  ).join('');
  return '<div class="rv parent-profile"><div class="parent-identity">' + avatar(kid, true) +
    '<input type="text" aria-label="宝宝名字" data-nm="' + i + '" value="' + esc(kid.name) +
    '" maxlength="8" style="width:7em"></div><span><label class="fl">上传头像<input type="file" accept="image/*" data-up="' +
    i + '" hidden></label>' + photoActions + '</span></div><h4>头像边框</h4>' +
    '<div class="parent-buttons" role="group" aria-label="头像边框">' + frames + '</div>';
}
