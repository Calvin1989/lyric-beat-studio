/* 外壳：换页面、左边的栏、提示、菜单、撤销按钮。每一块的内容在各自的文件里。
   page：boot 正在打开上次的项目，home 首页，song 歌曲和歌词，proof 校对听写的歌词，edit 编辑器，export 导出（盖在编辑器上的一层）。
   side：编辑器左边开着哪一栏。looks 风格，list 歌词，track 歌曲；
   lineOn：右边“选中的这一句”开着没有。窄屏上它盖在左边那一栏上面 */
let page = 'boot',
  side = 'looks',
  lineOn = false,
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
  sideOn = (...K) => onEdit() && K.includes(side),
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
    /* 编辑器里总有一句是选中的，打开右边就有东西 */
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
    const e = { home: 'start', song: 'song', proof: 'proof' }[p];
    if (e) enter($(e).firstElementChild, { y: 14 });
  }
  requestAnimationFrame(paint);
}
$('expQ').onclick = $('veil').onclick = () => go('edit');

/* 左边的栏 */
const SIDES = { looks: '风格', list: '歌词', track: '歌曲' };
function openSide(k) {
  if (busy || !canGo('edit')) return;
  if (!onEdit()) go('edit');
  if (!onEdit()) return;
  /* 横着拿时右边一次只放得下一样 */
  if (fineOn && lying.matches) $('fineBtn').click();
  flush();
  pickEnd();
  $('props').scrollTop = 0;
  const was = side;
  side = k;
  if (k !== was) $('look').scrollTop = 0;
  /* 改歌词时右边陪着；宽屏才放得下 */
  const on = k === 'list' && !narrow.matches;
  if (on === lineOn) {
    bus.emit('side');
    paint();
  } else setLine(on);
}
/* 右边那一栏打开、关上，画面跟着滑过去 */
function setLine(on) {
  if (lineOn === on) return;
  if (!on) {
    flush();
    setLoop(false);
  }
  glideView(() => {
    lineOn = on;
    bus.emit('side');
    paint();
  });
  if (on) enter($('props'), narrow.matches ? { y: 24 } : { x: 24 });
}
$('propsX').onclick = () => setLine(false);
function sideForm() {
  $('app').dataset.side = side;
  $('app').classList.toggle('line', lineOn);
  $('lookT').textContent = SIDES[side];
  for (const b of $('tabs').children) {
    b.setAttribute('aria-selected', b.dataset.t === side);
    b.disabled = busy;
  }
}
for (const b of $('tabs').children) b.onclick = () => openSide(b.dataset.t);
bus.on('step side state', sideForm);
/* 改第 i 句：不换左边的栏。画面停在原地，go 为真才跳到这一句 */
function openLine(i, go_ = false) {
  setLine(true);
  select(i, go_);
}
/* 刚做好的歌：停在第一句唱完的地方，一打开就看得到字，不是空的前奏 */
function openNew() {
  side = 'looks';
  lineOn = false;
  if (show.length) cue(goodAt(show[0]));
  go('edit');
  playSoon();
}
/* 刚做好就自己放给人看。先等头几张照片到齐、左边的风格小图换成这首歌的（放歌时不画小图），最多等 4 秒；
   这时人已经动手点了别的，就不抢 */
let soonNo = 0;
async function playSoon() {
  const me = ++soonNo,
    off_ = () => soonNo++;
  if (!show.length || S.demo) return;
  addEventListener('pointerdown', off_, { once: true });
  addEventListener('keydown', off_, { once: true });
  const z = performance.now() + 4000,
    nap = ms => new Promise(r => setTimeout(r, ms));
  await Promise.race([needWorld(), nap(4000)]);
  while (me === soonNo && looksLeft() && performance.now() < z) await nap(100);
  if (me === soonNo && onEdit() && !playing && !working) start(playFrom());
}
/* 从哪儿放起：前奏长的，不让人干等，唱之前几秒开始 */
const playFrom = () => (show[0].t > 9 ? show[0].t - 4 : 0);
/* 折起来的几组，记住人的选择 */
for (const id of ['picD', 'atD', 'fineD', 'secD', 'moreD']) {
  const k = 'lyric-fold-' + id;
  $(id).open = mem(k) ? mem(k) === '1' : id === 'picD';
  /* 点的时候它还没有变 */
  $(id).firstElementChild.addEventListener('click', () => mem(k, $(id).open ? '0' : '1'));
}
narrow.onchange = () => {
  setLine(side === 'list' && !narrow.matches);
  setFine();
};

/* 时间轴：对时间才用得着，平时收着。打开过就记住 */
let fineOn = false;
const TL = 'lyric-tl';
function setFine() {
  const on = (onEdit() || (page === 'export' && !narrow.matches)) && mem(TL) === '1';
  press($('fineBtn'), on);
  $('app').classList.toggle('fine', on);
  if (on === fineOn) return;
  fineOn = on;
  bus.emit('fine', on);
}
$('fineBtn').onclick = () => {
  mem(TL, fineOn ? '0' : '1');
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
$('skin').onclick = () => {
  $('mHelp').hidePopover();
  setSkin(isDark() ? 'light' : 'dark');
};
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
