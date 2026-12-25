/* 外壳：换页面、标签、提示、菜单、撤销按钮。每一块的内容在各自的文件里。
   page：home 放歌，pick 选模板，export 导出；lyrics、look、photo 都是编辑器，差别只在左边开着哪一栏：
   lyrics 是歌词，look 是模板、文字、背景、装饰，photo 是背景里的“我的素材”。画面、右边的这一句、时间轴一直都在 */
let toastT = 0,
  page = 'home',
  back_ = { p: 'lyrics', k: 'tpl' }; /* 从哪个标签去的导出，回来还在那里 */
const narrow = matchMedia('(max-width:899px)');
bus.on('say', (s, stay) => {
  const e = $('toast');
  if (page === 'home') {
    $('goNote').textContent = s;
    return;
  }
  e.textContent = s;
  e.hidden = !s;
  clearTimeout(toastT);
  toastT = setTimeout(() => (e.hidden = true), stay ? 9000 : 5000);
});
const onWork = () => page !== 'home' && page !== 'pick',
  onEdit = () => onWork() && page !== 'export',
  ready = () => !!buf && show.length > 0,
  canGo = p => p === 'home' || (!!buf && S.lines.length > 0 && (p === 'pick' || p === 'lyrics' || (ready() && !working)));
/* 换页面。歌和歌词没齐，后面的去不了 */
function go(p) {
  if (p === 'home' && S.demo) {
    bus.emit('leave');
    return;
  }
  if (busy || !canGo(p)) return;
  if (tap) bus.emit('ended');
  flush();
  const old = page;
  if (p !== old) {
    if (p === 'home' || p === 'pick' || p === 'export') stop();
    $('toast').hidden = true;
  }
  if (p === 'export' && onEdit()) back_ = { p: old, k: subNow() };
  const change = () => {
    page = p;
    $('app').dataset.page = p;
    /* 编辑器里总有一句是选中的，右边不会空着 */
    if (onEdit() && sel < 0 && show.length) {
      const x = lineAt(now()) || show[0];
      setSel(x.i);
      if (p !== 'lyrics' && !playing && now() < show[0].t) cue(show[0].t + 0.001);
      bus.emit('select', x.i, { moved: true, go: false });
    }
    setFine();
    refreshState();
    bus.emit('step', p);
    paint();
  };
  if (p === old) change();
  else {
    glideView(change);
    if (p === 'home') enter(document.querySelector('.card'), { y: 14 });
    else if (p === 'pick') enter($('pick').firstElementChild, { y: 14 });
  }
  requestAnimationFrame(paint);
}
const goBackEdit = () => {
  if (back_.p === 'look') openSub(back_.k);
  else go(back_.p);
};
for (const b of document.querySelectorAll('[data-x]')) b.onclick = goBackEdit;

/* 左边的图标栏。歌词、模板、文字、背景、装饰，“背景”里又分内置的和自己的素材。
   窄屏上右边那一栏放不下，“本句”也成了一个标签，看的是列表还是本句记在 data-m 里 */
let bgKind = 'bg';
const LOOK = { tpl: ['模板', '用到整首'], fx: ['文字', ''], bg: ['背景', ''], more: ['装饰', '用到整首'] };
const tabNow = () =>
  page === 'lyrics' ? (narrow.matches && $('app').dataset.m === 'line' ? 'line' : 'list') : page === 'photo' ? 'bg' : page === 'look' ? subNow() : '';
function setM(m) {
  $('app').dataset.m = m;
  tabForm();
}
function openTab(t) {
  if (t === 'list') {
    if (page !== 'lyrics') go('lyrics');
    setM('list');
    return;
  }
  if (t === 'line') {
    setM('line');
    go('lyrics');
  } else if (t === 'bg' && bgKind === 'photo') {
    $('look').dataset.sub = 'bg';
    go('photo');
  } else openSub(t);
}
function tabForm() {
  const t = tabNow();
  [$('lookT').textContent, $('lookN').textContent] = LOOK[subNow()] || LOOK.tpl;
  for (const b of $('tabs').children) {
    b.setAttribute('aria-selected', b.dataset.t === t);
    b.disabled = busy || !canGo(['list', 'line'].includes(b.dataset.t) ? 'lyrics' : 'look');
  }
  for (const b of document.querySelectorAll('.kind button')) press(b, b.dataset.k === bgKind);
}
for (const b of $('tabs').children) b.onclick = () => openTab(b.dataset.t);
for (const b of document.querySelectorAll('.kind button'))
  b.onclick = () => {
    bgKind = b.dataset.k;
    openTab('bg');
  };
bus.on('step tab state', tabForm);
/* 折起来的几组，记住人的选择 */
for (const id of ['fineD', 'secD']) {
  const k = 'lyric-fold-' + id;
  $(id).open = mem(k) === '1';
  $(id).addEventListener('toggle', () => mem(k, $(id).open ? '1' : '0'));
}
narrow.onchange = () => {
  tabForm();
  setFine();
};

/* 时间轴：默认开着，自己收起过就记住。窄屏地方小，默认收着。导出时让给片段范围 */
let fineOn = false;
const TL = 'lyric-tl',
  wantTL = () => (narrow.matches ? $('app').dataset.tl === '1' : mem(TL) !== '0');
function setFine() {
  const on = onEdit() && wantTL();
  press($('fineBtn'), on);
  $('app').classList.toggle('fine', on);
  if (on === fineOn) return;
  fineOn = on;
  bus.emit('fine', on);
}
$('fineBtn').onclick = () => {
  const on = !fineOn;
  if (narrow.matches) $('app').dataset.tl = on ? '1' : '';
  else mem(TL, on ? '1' : '0');
  glideView(() => {
    setFine();
    paint();
  });
  if (fineOn) enter($('time'), { y: 24 });
};
const navs = document.querySelectorAll('[data-p]');
bus.on('state', () => {
  for (const b of navs) {
    const p = b.dataset.p;
    if (p === page) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
    b.disabled = busy || !canGo(p);
  }
  $('app').classList.toggle('busy', busy);
  $('app').classList.toggle('none', !buf || !S.lines.length);
});
/* 顶上的点现在这一页什么也不做，正在填的东西不会没 */
for (const b of navs)
  b.onclick = () => {
    if (!b.getAttribute('aria-current')) go(b.dataset.p);
  };
/* 一直撤销到放歌词之前：编辑器里已经没东西可改，回到放歌词那一页，说清楚怎么回来 */
let undone = false;
bus.on('history', () => {
  undone = !!buf && !S.demo && !S.lines.length && hi < hist.length - 1;
  if (undone && onWork()) {
    go('home');
    say('歌词已经全部撤销了。');
  }
  $('redoLy').hidden = !undone;
  /* 编辑器里总有一句是选中的 */
  if (onEdit() && sel < 0 && show.length && !tap) select(show[0].i, false);
});
$('redoLy').onclick = () => {
  while (!S.lines.length && hi < hist.length - 1) travel(1);
  say('');
  go('lyrics');
};
bus.on('history', () => {
  $('undo').disabled = hi <= 0;
  $('redo').disabled = hi >= hist.length - 1;
});
bus.on('saved', t => {
  $('saved').textContent = t;
  /* 手机上地方小，平安无事就不写，没存下才说 */
  $('saved').classList.toggle('bad', /无法|没存下/.test(t));
});
bus.on('twice', () => say('另一个窗口也打开了歌词卡点台，两边会互相盖掉，请只留一个。', 1));
bus.on('unkept', id => {
  persist();
  say(
    `浏览器的空间不够，${id === 'song' ? '这首歌' : '有照片或视频'}没存下来，关掉网页就要重新选。可以点“项目”里的“保存成文件”。`,
    1
  );
});
$('undo').onclick = () => travel(-1);
$('redo').onclick = () => travel(1);
/* 小菜单贴着按钮打开。同一个菜单可能有好几个按钮能打开，记住刚点的是哪个 */
let opener = null;
addEventListener('click', e => (opener = e.target.closest('[popovertarget]') || opener), true);
for (const m of document.querySelectorAll('.menu'))
  m.addEventListener('beforetoggle', e => {
    if (e.newState !== 'open' || !opener) return;
    requestAnimationFrame(() => {
      const q = opener.getBoundingClientRect(),
        z = m.getBoundingClientRect(),
        up = q.top - z.height - 6;
      m.style.left = clamp(q.left, 8, innerWidth - z.width - 8) + 'px';
      m.style.top = (up > 8 && q.top > innerHeight / 2 ? up : Math.min(q.bottom + 6, innerHeight - z.height - 8)) + 'px';
    });
  });
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
$('skin').onclick = () => setSkin(isDark() ? 'light' : 'dark');
