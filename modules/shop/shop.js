/* FamilyPoints gift shop */
(() => {
  let selected = -1;
  let pending = false;
  let reloadMessage = '';
  const shopButton = (action, value, text, extra = '') =>
    '<button type="button" data-shop-' + action + '="' + value + '"' + extra + '>' + text + '</button>';
  const points = value => Number(value.toFixed(8));

  function history(kid) {
    const rows = kid.e.filter(entry => entry.kind === 'redemption' && entry.s === 'ok')
      .reverse().map(entry => '<li class="rv"><span>' + esc(entry.d) + ' · ' +
        esc(entry.gift) + '</span><b>' + esc(entry.p) + ' 分</b></li>');
    return '<h4>领取记录</h4>' + (rows.length ? '<ul class="shop-gifts">' +
      rows.join('') + '</ul>' : '<p>还没有领取过礼物。</p>');
  }

  function showShop(note = '') {
    if (pending) return;
    if (reloadMessage) {
      modal('请核对兑换记录', '<p role="alert">' + esc(reloadMessage) + '</p>' +
        shopButton('reload', '', '刷新查看记录'), false);
      return;
    }
    const kid = S.kids[selected];
    const balance = kid && bal(kid);
    const buttons = S.kids.map((child, i) => shopButton('child', i, esc(child.name),
      ' aria-pressed="' + (i === selected) + '"')).join('');
    const gifts = kid ? giftsFor(kid).map(({name, price}, i) => {
      const shortfall = balance < price ? '<small>还差 ' + points(price - balance) + ' 分</small>' : '';
      return '<li class="rv"><div><div class="project-title"><strong class="project-name" title="' +
        esc(name) + '">' + esc(name) + '</strong> <span class="task-points">' +
        esc(price) + ' 星</span></div>' + shortfall + '</div>' +
        shopButton('gift', i, '兑换', shortfall ? ' disabled' : '') + '</li>';
    }) : [];
    let body = '<h4>选择宝宝</h4><div class="parent-buttons" role="group" aria-label="选择兑换的宝宝">' +
      buttons + '</div>';
    if (kid) {
      body += '<p>' + esc(kid.name) + '的余额 <b>' + points(balance) + ' 星</b></p><h4>礼物</h4>' +
        (gifts.length ? '<ul class="shop-gifts">' + gifts.join('') + '</ul>' : '<p>家长还没添加礼物。</p>') +
        history(kid);
    }
    modal('🛒 兑换商店', (note ? '<p role="status">' + esc(note) + '</p>' : '') + body, false);
  }

  function chooseGift(index) {
    const kid = S.kids[selected];
    if (!kid || pending || reloadMessage || blocked || !ready) return;
    const offer = giftsFor(kid)[index];
    if (!offer) return;
    const {name: gift, price} = offer;
    const balance = bal(kid);
    if (balance < price) return showShop();
    const order = { child: selected, index, kid, gift, price, balance, version, week: starWeek() };
    modal('确认兑换', '<p>' + esc(kid.name) + '要领取「' + esc(gift) + '」吗？</p><p>将扣除 <b>' +
      price + ' 分</b>，余额从 ' + points(balance) + ' 分变为 <b>' + points(balance - price) +
      ' 分</b>。</p>' + shopButton('back', '', '返回商店'), '确认扣除 ' + price + ' 分并兑换', () => {
        if (!order.used) {
          order.used = true;
          redeem(order);
        }
        return false;
      });
  }

  async function redeem(order) {
    if (pending || blocked || !ready || reloadMessage) return;
    if (saving || queued) return showShop('正在保存之前的修改，请稍后再选择礼物。');
    const offer = giftsFor(order.kid)[order.index];
    if (S.kids[order.child] !== order.kid || offer?.name !== order.gift ||
        version !== order.version || offer.price !== order.price || bal(order.kid) !== order.balance ||
        order.week !== starWeek()) {
      return showShop('余额或礼物已更新，请重新确认。');
    }
    // The ledger entry doubles as the receipt. A single versioned write commits both.
    const now = new Date();
    const entry = { kind: 'redemption', redemptionId: crypto.randomUUID(), gift: order.gift,
      redeemedAt: now.toISOString(), d: ds(now), tid: -10000, t: '兑换：' + order.gift, p: -order.price, s: 'ok' };
    const draft = JSON.parse(JSON.stringify(S));
    draft.kids[order.child].e.push(entry);
    if (typeof recordLog === 'function') {
      recordLog('兑换', '兑换「' + order.gift + '」', order.kid.name, -order.price, draft);
    }
    pending = saving = true;
    $('dcancel').disabled = true;
    $('featureNav').inert = true;
    modal('正在兑换', '<p role="status">正在保存领取记录…</p>', false);
    try {
      const response = await fetch('/api/state', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: order.version, state: draft }), signal: AbortSignal.timeout(20000) });
      if (response.status === 409) reloadMessage = '另一台设备已更新数据，本次未扣分。请刷新后查看最新余额和领取记录。';
      if (response.status === 401) reloadMessage = '家庭验证已过期，本次未扣分。请刷新并重新验证。';
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (result.version !== order.version + 1) throw new Error('请刷新核对本次领取记录。');
      version = result.version;
      order.kid.e.push(entry);
      if (typeof recordLog === 'function') {
        recordLog('兑换', '兑换「' + order.gift + '」', order.kid.name, -order.price);
      }
      cache();
    } catch {
      reloadMessage ||= '未收到保存结果。请刷新核对领取记录，以免重复扣分。';
    } finally {
      pending = saving = false;
      $('dcancel').disabled = false;
      $('featureNav').inert = false;
      if (queued && !blocked) flush();
    }
    if (reloadMessage) return showShop();
    render();
    closeFeaturePanel();
    status('兑换成功，已领取「' + order.gift + '」');
  }

  $('bShop').onclick = () => { selected = -1; showShop(); };
  $('db').addEventListener('click', event => {
    const button = event.target.closest('button[data-shop-child],button[data-shop-gift],button[data-shop-back],button[data-shop-reload]');
    if (!button || button.disabled || pending) return;
    const data = button.dataset;
    if (data.shopReload !== undefined) return location.reload();
    if (data.shopChild !== undefined) {
      selected = Number(data.shopChild);
      showShop();
      dlg.querySelector('[data-shop-child="' + selected + '"]')?.focus();
    } else if (data.shopGift !== undefined) chooseGift(Number(data.shopGift));
    else showShop();
  });
})();
