/* 外壳：换页面、提示、菜单、撤销按钮。每一页的内容在各自的文件里。
   page：home 放歌，pick 挑样子，film 成片，lyrics 改歌词，look 换样子，photo 放照片，export 导出。
   后面四个只是在成片右边打开一个面板，同一时间只有一个，点“完成”就收起来 */
let toastT = 0,
  page = 'home',
  closeTo = 'film';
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
  closeTo = 'film';
  const change = () => {
    page = p;
    $('app').dataset.page = p;
    if (p !== 'lyrics') setFine(false);
    if (p === 'look' || p === 'photo') {
      const x = lineAt(now()) || show[0];
      if (sel < 0 || playing) setSel(x.i);
      if (!playing && now() < show[0].t) {
        setSel(show[0].i);
        cue(show[0].t + 0.001);
      }
    }
    refreshState();
    bus.emit('step', p);
    paint();
  };
  if (p === old) change();
  else {
    glideView(change);
    arrive(p);
  }
  requestAnimationFrame(paint);
}
/* 从歌词里点进来换这一句的样子，换完要回到歌词 */
const comeBack = p => (closeTo = p);
const PANELS = { lyrics: 'left', look: 'look', photo: 'pic', export: 'exp' };
function arrive(p) {
  if (p === 'home') enter(document.querySelector('.card'), { y: 14 });
  else if (p === 'pick') enter($('pick').firstElementChild, { y: 14 });
  else if (PANELS[p]) enter($(PANELS[p]), { x: 28, ms: 260 });
}
for (const b of document.querySelectorAll('[data-x]')) b.onclick = () => go(closeTo);
/* 细调：时间轴和数字，平时收着 */
let fineOn = false;
function setFine(on) {
  fineOn = on && page === 'lyrics';
  $('app').classList.toggle('fine', fineOn);
  press($('fineBtn'), fineOn);
  bus.emit('fine', fineOn);
}
function fine(on) {
  if (on === fineOn) return;
  flush();
  glideView(() => {
    setFine(on);
    paint();
  });
  if (!fineOn) return;
  enter($('props'), { x: 24 });
  enter($('time'), { y: 24 });
}
$('fineBtn').onclick = () => fine(true);
$('fineX').onclick = () => fine(false);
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
/* 下面四个按钮再点一次就是收起；顶上的点现在这一页什么也不做，正在填的东西不会没 */
for (const b of navs)
  b.onclick = () => {
    if (!b.getAttribute('aria-current')) go(b.dataset.p);
    else if (b.closest('#nav')) go('film');
  };
bus.on('history', () => {
  $('undo').disabled = hi <= 0;
  $('redo').disabled = hi >= hist.length - 1;
});
bus.on('saved', t => ($('saved').textContent = t));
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
