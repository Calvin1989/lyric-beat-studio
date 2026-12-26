/* 外壳：换页面、左边的栏、提示、菜单、撤销按钮。每一块的内容在各自的文件里。
   page：boot 正在打开上次的项目，home 首页，song 歌曲和歌词，proof 校对听写的歌词，pick 选模板，edit 编辑器，export 导出（盖在编辑器上的一层）。
   side：编辑器左边开着哪一栏。list 歌词，tpl 模板，fx 动画，bg 内置背景，photo 自己的素材，more 装饰，track 歌曲；
   窄屏放不下右边那一栏，它也成了一个标签，叫 line */
let page = 'boot',
  side = 'list',
  bgSide = 'bg' /* “背景”上次看的是内置的还是自己的素材 */,
  toastT = 0;
/* 手机和窄窗口。css/layout.css 里写的是同样的条件 */
const narrow = matchMedia('(max-width:899px),(max-height:500px)'),
  lying = matchMedia('(max-height:500px) and (min-width:600px)'); /* 横着拿的手机 */
bus.on('say', (s, stay, act) => {
  if (page === 'song') {
    $('goNote').textContent = s;
    return;
  }
  const e = $('toast');
  e.textContent = s;
  if (act) {
    const b = mk('button', 'quiet', act[0]);
    b.onclick = () => {
      e.hidden = true;
      act[1]();
    };
    e.append(b);
  }
  e.hidden = !s;
  clearTimeout(toastT);
  toastT = setTimeout(() => (e.hidden = true), stay ? 9000 : 5000);
});
const onEdit = () => page === 'edit',
  onWork = () => onEdit() || page === 'export',
  sideOn = (...K) => onEdit() && !S.plain && K.includes(side),
  ready = () => !!buf && show.length > 0,
  canGo = p => ['home', 'song'].includes(p) || (!!buf && S.lines.length > 0 && (p !== 'export' || (ready() && !working)));
/* 换页面。歌和歌词没齐，后面的去不了 */
function go(p) {
  if (p === 'home' && S.demo) {
    bus.emit('leave');
    return;
  }
  if (busy || !canGo(p)) return;
  /* 听写的草稿还没校对完，先去校对 */
  if (p === 'edit' && S.draft) p = 'proof';
  if (tap) bus.emit('ended');
  flush();
  const old = page;
  if (p !== old) {
    if (p !== 'edit') stop();
    $('toast').hidden = true;
  }
  const change = () => {
    page = p;
    $('app').dataset.page = p;
    $('veil').hidden = p !== 'export';
    for (const e of document.querySelectorAll('header,#tabs,#left,#look,#props,.tools,#time')) e.inert = p === 'export';
    /* 编辑器里总有一句是选中的，右边不会空着 */
    if (onEdit() && sel < 0 && show.length) {
      const x = lineAt(now()) || show[0];
      setSel(x.i);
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
    const e = { home: 'start', song: 'song', proof: 'proof', pick: 'pick' }[p];
    if (e) enter($(e).firstElementChild, { y: 14 });
  }
  requestAnimationFrame(paint);
}
$('expQ').onclick = $('veil').onclick = () => go('edit');

/* 左边的栏 */
const SIDES = {
  tpl: ['模板', '用到整首'],
  fx: ['动画', ''],
  bg: ['背景', ''],
  photo: ['背景', ''],
  more: ['装饰', '用到整首'],
  track: ['歌曲', '']
};
/* 画面的几栏要等每句都有了时间才打得开 */
const canSide = k => canGo('edit') && (['list', 'line', 'track'].includes(k) || (ready() && !working));
function openSide(k) {
  if (k === 'line' && !narrow.matches) k = 'list';
  if (busy || !canSide(k)) return;
  if (!onEdit()) go('edit');
  if (!onEdit()) return;
  setPlain(false);
  /* 横着拿时右边一次只放得下一样 */
  if (fineOn && lying.matches) $('fineBtn').click();
  if (side === k) return;
  flush();
  side = k;
  if (k === 'bg' || k === 'photo') bgSide = k;
  $('look').scrollTop = 0;
  bus.emit('side');
  reform();
  paint();
}
function sideForm() {
  $('app').dataset.side = side;
  [$('lookT').textContent, $('lookN').textContent] = SIDES[side] || ['', ''];
  for (const b of $('tabs').children) {
    b.setAttribute('aria-selected', b.dataset.t === (side === 'photo' ? 'bg' : side));
    b.disabled = busy || !canSide(b.dataset.t);
  }
  for (const b of $('bgKind').children) press(b, b.dataset.v === side);
}
for (const b of $('tabs').children) b.onclick = () => openSide(b.dataset.t === 'bg' ? bgSide : b.dataset.t);
for (const b of $('bgKind').children) b.onclick = () => openSide(b.dataset.v);
bus.on('step side state', sideForm);
/* 要改某一句了：把歌词那一栏和右边的这一句都打开 */
function showLine() {
  setPlain(false);
  if (!sideOn('list', 'line')) openSide('list');
  openRight('line');
}
/* 右边的两个标签：选中的歌词、整个视频 */
function openRight(k) {
  $('props').dataset.tab = k;
  inkMove(k);
  for (const b of $('right').children) b.setAttribute('aria-selected', b.dataset.v === k);
}
for (const b of $('right').children) b.onclick = () => openRight(b.dataset.v);
/* 折起来的几组，记住人的选择 */
for (const id of ['fineD', 'emF', 'secD', 'picD', 'inkD']) {
  const k = 'lyric-fold-' + id;
  $(id).open = mem(k) === '1';
  $(id).addEventListener('toggle', () => mem(k, $(id).open ? '1' : '0'));
}
narrow.onchange = () => {
  if (side === 'line') openSide('line');
  setFine();
};

/* 时间轴：默认开着，自己收起过就记住。窄屏地方小，默认收着 */
let fineOn = false;
const TL = 'lyric-tl',
  wantTL = () => (narrow.matches ? $('app').dataset.tl === '1' : mem(TL) !== '0');
function setFine() {
  const on = !S.plain && (onEdit() || (page === 'export' && !narrow.matches)) && wantTL();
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
bus.on('state', () => {
  $('toExp').disabled = busy || !canGo('export');
  $('home').disabled = busy;
  $('app').classList.toggle('busy', busy);
});
$('toExp').onclick = () => go('export');
$('home').onclick = () => page !== 'home' && go('home');
/* 一直撤销到放歌词之前：编辑器里已经没东西可改，回到放歌词那一页，说清楚怎么回来 */
bus.on('history', () => {
  const undone = !!buf && !S.demo && !S.lines.length && hi < hist.length - 1;
  if (undone && onWork()) {
    go('song');
    say('歌词已经全部撤销了。');
  }
  $('redoLy').hidden = !undone;
  if (onEdit() && sel < 0 && show.length && !tap) select(show[0].i, false);
  $('undo').disabled = hi <= 0;
  $('redo').disabled = hi >= hist.length - 1;
});
$('redoLy').onclick = () => {
  while (!S.lines.length && hi < hist.length - 1) travel(1);
  say('');
  openSide('list');
};
bus.on('saved', t => {
  $('saved').textContent = t;
  /* 手机上地方小，平安无事就不写，没存下才说 */
  $('saved').classList.toggle('bad', /无法|没存下/.test(t));
});
/* 换到别的窗口去做了，这边就停下。正在导出、或者导好了还没保存的，等离开导出再说 */
bus.on('twice state step', () => {
  if (!taken || $('dTwice').open || busy || (page === 'export' && made)) return;
  stop();
  $('dTwice').showModal();
});
/* 重新打开网页，读到的就是那边最后存的 */
$('dTwice').onclose = () => location.reload();
bus.on('unkept', id => {
  persist();
  say(
    `浏览器的空间不够，${id === 'song' ? '这首歌' : '有照片或视频'}没存下来，关掉网页就要重新选。可以点左上角的项目名，用“保存成文件”留一份。`,
    1
  );
});
$('undo').onclick = () => travel(-1);
$('redo').onclick = () => travel(1);
$('skin').onclick = () => setSkin(isDark() ? 'light' : 'dark');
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
