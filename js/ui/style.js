/* 外观的几个标签：tpl 模板，fx 文字，bg 背景，more 更多 */
let emAt = -1;
const subNow = () => $('look').dataset.sub;
function openSub(k) {
  $('look').dataset.sub = k;
  if (k === 'bg') bgKind = 'bg';
  if (page !== 'look') go('look');
  if (page !== 'look') return;
  bus.emit('tab');
  bus.emit('form');
  $('look').scrollTop = 0;
}
/* 改完这一句，觉得好就用到整段、整首 */
function spread(v) {
  const x = S.lines[hereI()];
  if (!x) return;
  setScope(v);
  applyTo(y => {
    if (y === x) return;
    for (const k of LINE_KEYS)
      if (x[k] == null) delete y[k];
      else y[k] = x[k];
  });
  bus.emit('form');
  say(v === 'all' ? '整首都用上了，不满意可以撤销。' : '这一段都用上了，不满意可以撤销。');
}
$('aimSec').onclick = () => spread('sec');
$('aimAll').onclick = () => spread('all');

/* 文字动画 */
for (const c of COMBOS)
  tile($('combos'), c.id, c.n, textTile({ cb: c.id }), () =>
    applyTo(x => {
      x.cb = c.id;
      delete x.mo;
      delete x.lk;
      delete x.ly;
    })
  );
for (const [box_, T, key, base] of [
  ['mos', MOTIONS, 'mo', { cb: 'none' }],
  ['lks', LOOKS, 'lk', { cb: 'none', mo: 'pop' }],
  ['lys', LAYOUTS, 'ly', { cb: 'none', mo: 'pop' }]
]) {
  const none = mk('button', 'tile txt', '跟随模板');
  none.dataset.v = '';
  none.onclick = () =>
    applyTo(x => {
      delete x[key];
    });
  $(box_).append(none);
  for (const id in T)
    tile($(box_), id, T[id].n, textTile({ ...base, [key]: id }), () =>
      applyTo(x => {
        x[key] = id;
      })
    );
}
$('fxAuto').onclick = () => {
  applyTo(x => {
    for (const k of ['cb', 'mo', 'lk', 'ly']) delete x[k];
  });
};
$('fxDice').onclick = () => {
  melt();
  S.fseed = (S.fseed || 0) + 1;
  for (const x of S.lines)
    if (scope === 'all' || target().includes(x)) for (const k of ['fx', 'cb', 'mo', 'lk', 'ly']) delete x[k];
  build();
  bus.emit('settled');
  after();
  showOff();
  say('换了一批，不喜欢可以再点，也可以撤销。');
};
/* 重点词 */
const EM = { big: '放大', line: '描边', glow: '发光', box: '色块' };
$('ems').innerHTML =
  '<button data-e="">恢复</button>' +
  Object.entries(EM)
    .map(([k, n]) => `<button data-e="${k}">${n}</button>`)
    .join('');
for (const b of $('ems').children)
  b.onclick = () => {
    const x = S.lines[hereI()];
    if (emAt < 0 || !x) return;
    x.em = { ...(x.em || {}) };
    if (b.dataset.e) x.em[emAt] = b.dataset.e;
    else delete x.em[emAt];
    after();
    showOff();
  };
function emForm() {
  const i = hereI(),
    x = S.lines[i],
    s = show.find(q => q.i === i);
  $('emF').hidden = !s;
  $('emN').textContent = s ? `这一句：${x.text}` : '';
  if ($('emF').hidden) return;
  if (emAt >= s.W.length) emAt = -1;
  const c = $('wchips');
  c.textContent = '';
  s.W.forEach((w, k) => {
    const b = mk('button', x.em && x.em[k] ? 'em' : '', w.w);
    press(b, k === emAt);
    b.onclick = () => {
      emAt = k === emAt ? -1 : k;
      emForm();
    };
    c.append(b);
  });
  $('ems').hidden = emAt < 0;
  for (const b of $('ems').children) press(b, ((x.em && x.em[emAt]) || '') === b.dataset.e);
}

/* 背景 */
$('bgAuto').onclick = () =>
  applyTo(x => {
    delete x.style;
  });
SCENES.forEach((c, k) => {
  const b = tile($('styles'), k, c.n, sceneTile(k), () =>
      applyTo(x => {
        x.style = k;
        /* 选了背景就是不要照片了 */
        for (const q of ['bg', 'bgs', 'bgy', 'vin']) delete x[q];
      })
    ),
    T = tiles.get(b);
  T.still = true;
  T.c.width = 480;
  T.c.height = 270;
});
$('shuffle').onclick = () => {
  melt();
  S.seed = (S.seed || 0) + 1;
  for (const x of target()) {
    delete x.pick;
    delete x.style;
  }
  build();
  bus.emit('settled');
  after();
  say('背景换了一批，不喜欢可以再点，也可以撤销。');
};
/* 面板跟着现在的选择刷新 */
function styleForm() {
  if (page !== 'look' || !show.length) return;
  const i = hereI(),
    x = S.lines[i],
    s = show.find(q => q.i === i),
    all = scope === 'all';
  if (!x) return;
  $('aimBar').hidden = all;
  $('aimBar').firstChild.textContent = scope === 'line' ? '这一句的动画和背景' : '这一段的动画和背景';
  $('aimSec').hidden = scope !== 'line';
  const cb = same_('cb'),
    F_ = s ? fxOf(s) : {};
  for (const b of $('combos').children) {
    press(b, cb === b.dataset.v);
    b.classList.toggle('now', cb !== b.dataset.v && F_.id === b.dataset.v);
  }
  const auto = cb === null && !['mo', 'lk', 'ly'].some(k => same_(k) !== null);
  press($('fxAuto'), auto);
  $('fxDice').disabled = !auto;
  for (const [p, k] of [
    ['mos', 'mo'],
    ['lks', 'lk'],
    ['lys', 'ly']
  ]) {
    const v = same_(k);
    for (const b of $(p).children) press(b, (v ?? (v === null ? '' : '?')) === b.dataset.v);
  }
  emForm();
  const st = same_('style'),
    bg = same_('bg');
  press($('bgAuto'), bg === null && st === null);
  $('shuffle').disabled = !(bg === null && st === null);
  for (const b of $('styles').children) {
    press(b, bg === null && String(st) === b.dataset.v);
    b.classList.toggle('now', !!s && !x.bg && String(s.st) === b.dataset.v);
  }
}
bus.on('step edited select form', styleForm);
bus.on('line', () => {
  if (page === 'look' && playing) styleForm();
});
