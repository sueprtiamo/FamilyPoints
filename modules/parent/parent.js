function fpParentOpen() {
  settings();
  dlg.querySelector('form').scrollTop = 0;
}

async function uploadAvatar(input) {
  const kid = S.kids[Number(input.dataset.up)];
  const url = URL.createObjectURL(input.files[0]);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    const scale = Math.min(1, 720 / Math.max(photo.naturalWidth, photo.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
    canvas.getContext('2d').drawImage(photo, 0, 0, canvas.width, canvas.height);
    if (input.isConnected && dlg.open) {
      editAvatarPosition(kid, canvas.toDataURL('image/jpeg', .84), {x: 50, y: 50, zoom: 100});
    }
  } catch {
    if (input.isConnected) {
      input.value = '';
      status('无法读取这张照片，请选择另一张。');
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}

function editAvatarPosition(kid, img, position) {
  const slider = (key, label, min, max) => '<label>' + label +
    '<input type="range" id="avatar-' + key + '" min="' + min + '" max="' + max +
    '" value="' + position[key] + '"></label>';
  const read = () => ({x: +$('avatar-x').value, y: +$('avatar-y').value, zoom: +$('avatar-zoom').value});
  modal('调整头像', '<div class="avatar-editor"><div class="avatar-preview">' +
    avatar({...kid, img, avatarPosition: position}, true) + '</div>' +
    slider('x', '左右位置', 0, 100) + slider('y', '上下位置', 0, 100) +
    slider('zoom', '放大比例', 100, 200) +
    '<button type="button" data-a="avatar-cancel">取消</button></div>', '保存头像', () => {
      if (!ready || blocked) return false;
      kid.img = img;
      kid.avatarPosition = read();
      save();
      render();
      settings();
      return false;
    });
  const editor = $('db').querySelector('.avatar-editor');
  const preview = editor.querySelector('.avatar-crop');
  editor.addEventListener('input', () => { preview.style.cssText = avatarPositionStyle(read()); });
}

function confirmParentDelete(name, remove) {
  if (!ready || blocked) return;
  const prompt = $('parentDeleteDialog');
  if (prompt.open) return;
  const scroll = window.scrollY;
  $('parentDeleteMessage').textContent = '确定删除「' + name + '」？';
  $('parentDeleteConfirm').onclick = () => {
    if (!prompt.open || !ready || blocked) return;
    prompt.close();
    remove();
    save();
    render();
    refreshParentSettings(scroll);
  };
  prompt.showModal();
}

function refreshParentSettings(scroll = window.scrollY, inputId) {
  settings();
  const details = inputId && $(inputId)?.closest('details');
  if (details) details.open = true;
  window.scrollTo({top: scroll, behavior: 'instant'});
}

function fpParentStars(kid, index) {
  const balance = bal(kid);
  const button = (action, label, disabled = false) =>
    '<button type="button" data-a="' + action + '" data-i="' + index + '"' +
    (disabled ? ' disabled' : '') + '>' + label + '</button>';
  return '<div class="rv parent-stars"><strong>可用星星 · ' + esc(balance) +
    '</strong><span class="fp-parent-actions">' + button('star-minus', '－1 星', balance < 1) +
    button('star-plus', '＋1 星') + '</span></div>';
}

function fpAdjustStars(kid, index, delta, action) {
  if (!ready || blocked || !kid || parentSection !== String(index)) return;
  if (delta < 0 && bal(kid) < 1) return;
  kid.e.push({kind: 'star-adjustment', d: ds(new Date()), tid: 0,
    t: '家长调整星星', p: delta, s: 'ok', creditedOn: starDate()});
  if (typeof recordLog === 'function') {
    recordLog('家长调整', delta > 0 ? '家长手动加星' : '家长手动减星', kid.name, delta);
  }
  save();
  render();
  settings();
  const button = dlg.querySelector('[data-a="' + action + '"]');
  (button?.disabled ? dlg.querySelector('[data-a="star-plus"]') : button)?.focus();
}

function fpParentTasks(kid, i) {
  if (!kid.tasks.length) return '';
  return sortableProjects('tasks', kid.tasks, task => task.t, (task, j) => {
    const target = ' data-i="' + i + '" data-j="' + j + '"';
    return '<div class="rv fp-parent-row"><span class="project-title"><span class="project-name" title="' +
      esc(task.t) + '">' + esc(task.t) + '</span> <strong class="task-points">+' + esc(task.p) +
      '分</strong></span><span class="fp-parent-actions"><button type="button" data-a="fp-parent-edit"' +
      target + '>编辑</button><button type="button" data-a="dt"' + target + '>删除</button></span></div>';
  });
}

function sortableProjects(key, items, name, row) {
  return '<div class="project-sort" data-sort-key="' + key + '">' +
    items.map((item, index) => '<div class="project-sort-row">' + row(item, index) +
      (items.length > 1 ? '<button type="button" class="project-grip" aria-label="移动' +
        esc(name(item)) + '" title="拖动排序，也可用上下方向键">⠿</button>' : '') +
      '</div>').join('') + '</div>';
}

function moveProject(list, from, to, offset = 0) {
  if (!ready || blocked || from === to) return;
  const key = list.dataset.sortKey;
  const kid = S.kids[Number(parentSection)];
  const items = (key === 'gifts' ? giftsFor(kid) : key === 'bonus' ? kidBonus(kid) : kid[key]).slice();
  if (!items[from] || !items[to]) return;
  const starts = Array.from(list.children, row => row.getBoundingClientRect().top);
  const [item] = items.splice(from, 1);
  items.splice(to, 0, item);
  const [top] = starts.splice(from, 1);
  starts.splice(to, 0, top + offset);
  kid[key] = items;
  save();
  render();
  refreshParentSettings();
  const rows = $('db').querySelector('.project-sort').children;
  rows[to].querySelector('.project-grip')?.focus({preventScroll: true});
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  Array.from(rows).forEach((row, index) => {
    const distance = starts[index] - row.getBoundingClientRect().top;
    if (Math.abs(distance) < 1) return;
    row.animate([
      {transform: 'translateY(' + distance + 'px)'},
      {transform: 'translateY(' + (-distance * .12) + 'px)', offset: .70},
      {transform: 'translateY(0)'}
    ], {duration: 270, easing: 'ease-out'});
  });
}

let projectDrag;
$('db').addEventListener('pointerdown', event => {
  const grip = event.target.closest('.project-grip');
  if (!grip || !ready || blocked || projectDrag || event.button !== 0) return;
  const row = grip.closest('.project-sort-row');
  const list = row.parentElement;
  const rows = Array.from(list.children);
  const from = rows.indexOf(row);
  projectDrag = {pointer: event.pointerId, row, list, rows, from, to: from,
    start: event.clientY, y: event.clientY, scroll: window.scrollY, offset: 0, frame: 0};
  grip.setPointerCapture(event.pointerId);
  row.classList.add('project-dragging');
});
function positionProject(drag) {
  drag.offset = drag.y - drag.start + (window.scrollY - drag.scroll);
  drag.row.style.translate = '0 ' + drag.offset + 'px';
  drag.to = drag.rows.filter(row => {
    if (row === drag.row) return false;
    const rect = row.getBoundingClientRect();
    return drag.y > rect.top + rect.height / 2;
  }).length;
  drag.list.classList.toggle('project-drop-before', drag.to < drag.from);
  drag.rows.forEach((row, index) => row.classList.toggle('project-drop-target',
    index === drag.to && drag.to !== drag.from));
}
function scrollProjectDrag() {
  const drag = projectDrag;
  if (!drag || !drag.row.isConnected) return;
  const bottom = $('featureNav').getBoundingClientRect().top;
  const step = drag.y < 56 ? -10 : drag.y > bottom - 48 ? 10 : 0;
  if (step) window.scrollBy(0, step);
  positionProject(drag);
  drag.frame = requestAnimationFrame(scrollProjectDrag);
}
$('db').addEventListener('pointermove', event => {
  const drag = projectDrag;
  if (!drag || event.pointerId !== drag.pointer) return;
  drag.y = event.clientY;
  positionProject(drag);
  if (Math.abs(drag.offset) > 5 && !drag.frame) drag.frame = requestAnimationFrame(scrollProjectDrag);
});
function finishProjectDrag(event) {
  const drag = projectDrag;
  if (!drag || event.pointerId !== drag.pointer) return;
  projectDrag = null;
  cancelAnimationFrame(drag.frame);
  drag.row.style.translate = '';
  drag.row.classList.remove('project-dragging');
  drag.rows.forEach(row => row.classList.remove('project-drop-target'));
  drag.list.classList.remove('project-drop-before');
  if (event.type === 'pointerup' && Math.abs(drag.offset) > 5) {
    moveProject(drag.list, drag.from, drag.to, drag.offset);
  }
}
$('db').addEventListener('click', event => {
  const filterBtn = event.target.closest('button[data-log-filter]');
  if (filterBtn && typeof activityLogHtml === 'function') {
    logFilter = filterBtn.dataset.logFilter;
    logExpanded = false;
    settings();
    dlg.querySelector('[data-log-filter="' + logFilter + '"]')?.focus();
    return;
  }
  if (event.target.closest('button[data-log-toggle]') && typeof activityLogHtml === 'function') {
    logExpanded = !logExpanded;
    settings();
  }
});
$('db').addEventListener('pointerup', finishProjectDrag);
$('db').addEventListener('pointercancel', finishProjectDrag);
$('db').addEventListener('lostpointercapture', finishProjectDrag);
$('db').addEventListener('keydown', event => {
  const row = event.target.closest('.project-grip')?.closest('.project-sort-row');
  if (!row || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const from = Array.from(row.parentElement.children).indexOf(row);
  moveProject(row.parentElement, from, from + (event.key === 'ArrowUp' ? -1 : 1));
});

let parentTaskScroll;
function fpParentReturn(i, j) {
  refreshParentSettings(parentTaskScroll);
  const button = dlg.querySelector('[data-a="fp-parent-edit"][data-i="' + i + '"][data-j="' + j + '"]');
  if (button) button.focus({preventScroll: true});
}

function fpParentEdit(kid, i, j) {
  const task = kid && kid.tasks[j];
  if (!task) return;
  parentTaskScroll = window.scrollY;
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
      if (typeof recordLog === 'function') {
        recordLog('设置', '修改每日任务「' + name + '」（+' + task.p + '分）', kid.name);
      }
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
