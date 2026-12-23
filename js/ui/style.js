/* 设计画面。先选改哪里（整首、这一段、这一句），再点想要的，马上放给你看 */
let ltab = 'tpl',
  emAt = -1;
for (const b of $('scope').children)
  b.onclick = () => {
    /* 从整首换到一段或一句，或者又点了一次：对准现在放到的地方 */
    const v = b.dataset.v,
      x = playing && (scope === 'all' || scope === v) && lineAt(now());
    setSel(x ? x.i : hereI());
    setScope(v);
    styleForm();
    bus.emit('aim');
  };
for (const b of $('ltabs').children)
  b.onclick = () => {
    if (ltab === b.dataset.t) return;
    const L = [...$('ltabs').children],
      way = L.indexOf(b) > L.findIndex(q => q.dataset.t === ltab) ? 1 : -1;
    ltab = b.dataset.t;
    styleForm();
    bus.emit('tab');
    $('look').scrollTop = 0;
    enter($('p-' + ltab), { x: way * 18, ms: 240 });
  };

/* 看样子时发现错字，在这里直接改 */
function closeText() {
  $('txE').textContent = '';
  $('txE').dataset.i = '';
  thaw();
}
$('scEd').onclick = () => {
  const i = hereI();
  if ($('txE').firstChild || !S.lines[i]) {
    closeText();
    return;
  }
  stop();
  select(i, false);
  $('txE').dataset.i = i;
  $('txE').append(textEditor(S.lines[i], closeText));
};

/* 文字花样 */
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
  const none = mk('button', 'tile txt', '跟着整套');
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
$('fxAuto').onclick = () =>
  applyTo(x => {
    for (const k of ['cb', 'mo', 'lk', 'ly']) delete x[k];
  });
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
  $('emF').hidden = scope !== 'line' || !s;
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
{
  const a = mk('button', 'tile txt wide_', '自动搭配');
  a.dataset.v = '';
  a.onclick = () =>
    applyTo(x => {
      delete x.style;
      delete x.bg;
      delete x.bgs;
      delete x.bgy;
    });
  $('styles').append(a);
}
SCENES.forEach((c, k) => {
  const b = tile($('styles'), k, c.n, sceneTile(k), () =>
      applyTo(x => {
        x.style = k;
        delete x.bg;
        delete x.bgs;
        delete x.bgy;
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
  for (const x of S.lines) {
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
  if (stepNo !== 3 || !show.length) return;
  const bar = $('look').querySelector('.scope');
  bar.hidden = !['fx', 'bg'].includes(ltab) || (ltab === 'fx' && rowsOn());
  setAimOn(!bar.hidden);
  const i = hereI(),
    x = S.lines[i],
    s = show.find(q => q.i === i);
  if (!x) return;
  for (const b of $('scope').children) press(b, b.dataset.v === scope);
  for (const b of $('ltabs').children) b.setAttribute('aria-selected', b.dataset.t === ltab);
  $('look').dataset.t = ltab;
  $('modeF').hidden = ltab !== 'fx';
  const ids = [...new Set(S.lines.map(q => q.sec))],
    n = ids.indexOf(x.sec) + 1,
    A = show.filter(q => q.sec === x.sec);
  $('scNote').textContent =
    scope === 'all'
      ? '点一个，整首歌都换。想分开换，选“这一段”。'
      : scope === 'sec'
        ? `只改第 ${n} 段${x.cho ? '（副歌）' : ''}，${A.length ? `${fmt(A[0].t)} 到 ${fmt(lastOf(A).end)}` : ''}。点下面的小卡片换一段。`
        : `只改“${x.text}”。用 ↑ ↓ 换一句。`;
  $('scNote').title = $('scNote').textContent;
  if (!s || +$('txE').dataset.i !== i) closeText();
  const cb = same_('cb'),
    F_ = s ? fxOf(s) : {};
  for (const b of $('combos').children) {
    press(b, cb === b.dataset.v);
    b.classList.toggle('now', cb !== b.dataset.v && F_.id === b.dataset.v);
  }
  press($('fxAuto'), cb === null && !['mo', 'lk', 'ly'].some(k => same_(k) !== null));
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
  for (const b of $('styles').children) {
    press(b, bg === null && (st === null ? '' : String(st)) === b.dataset.v);
    b.classList.toggle('now', !!s && !x.bg && String(s.st) === b.dataset.v);
  }
}
bus.on('step edited select form', styleForm);
bus.on('line', () => {
  if (stepNo === 3 && playing) styleForm();
});
