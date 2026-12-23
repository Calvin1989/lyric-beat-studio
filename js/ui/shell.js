/* 外壳：换页面、提示、菜单、撤销按钮。每一页的内容在各自的文件里。
   stepNo：1 开始页，2 校对歌词，3 设计画面，4 导出 */
let toastT = 0,
  stepNo = 1;
bus.on('say', (s, stay) => {
  const e = $('toast'),
    n = $('goNote');
  if (stepNo === 1) {
    n.textContent = s;
    return;
  }
  e.textContent = s;
  e.hidden = !s;
  clearTimeout(toastT);
  toastT = setTimeout(() => (e.hidden = true), stay ? 9000 : 5000);
});
const ready = () => !!buf && show.length > 0;
/* 换页面。歌和歌词没齐，后面的点不动 */
function goStep(n) {
  if (n === 1 && S.demo) {
    bus.emit('leave');
    return;
  }
  if (busy || (n > 1 && (!buf || !S.lines.length)) || (n > 2 && !ready())) return;
  if (tap) bus.emit('ended');
  const old = stepNo;
  if (n !== old) {
    if (n === 1 || n === 4) stop();
    $('toast').hidden = true;
  }
  const change = () => {
    stepNo = n;
    $('app').dataset.step = n;
    if (n !== 2) setFine(false);
    if (n > 2 && sel < 0 && show[0]) setSel(show[0].i);
    if (n === 3 && !playing && show[0] && now() < show[0].t) {
      setSel(show[0].i);
      cue(show[0].t + 0.001);
    }
    refreshState();
    bus.emit('step', n);
    paint();
  };
  if (n === old) change();
  else {
    glideView(change);
    arrive(n, old);
  }
  requestAnimationFrame(paint);
}
/* 工作台三页共用一个版面，换的只有左边的面板，预览不动 */
function arrive(n, old) {
  if (n === 1) {
    enter(document.querySelector('.card'), { y: 14 });
    return;
  }
  const way = old === 1 ? -1 : n > old ? 1 : -1;
  enter($(['left', 'look', 'exp'][n - 2]).firstElementChild, { x: way * 18, ms: 240 });
  if (old === 1) enter($('secs'), { y: 18, delay: 60 });
}
/* 细调：时间轴和数字，平时收着 */
let fineOn = false;
function setFine(on) {
  fineOn = on && stepNo === 2;
  $('app').classList.toggle('fine', fineOn);
  press($('fineBtn'), fineOn);
  bus.emit('fine', fineOn);
}
function fine(on) {
  if (on === fineOn) return;
  glideView(() => {
    setFine(on);
    paint();
  });
  if (!fineOn) return;
  enter($('props'), { x: 24 });
  enter($('time'), { y: 24 });
}
$('fineBtn').onclick = () => fine(!fineOn);
const navs = document.querySelectorAll('header [data-s]');
bus.on('state', () => {
  for (const b of navs) {
    const n = +b.dataset.s;
    if (n === stepNo) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
    b.disabled = busy || (n > 1 && (!buf || !S.lines.length)) || (n > 2 && (!ready() || working));
  }
  $('app').classList.toggle('busy', busy);
  $('app').classList.toggle('none', !buf || !S.lines.length);
});
for (const b of navs)
  b.onclick = () => b.getAttribute('aria-current') || goStep(+b.dataset.s); /* 点现在这一页什么也不做，正在填的东西不会没 */
bus.on('history', () => {
  $('undo').disabled = hi <= 0;
  $('redo').disabled = hi >= hist.length - 1;
});
bus.on('saved', t => ($('saved').textContent = t));
bus.on('unkept', id => {
  persist();
  say(
    `浏览器的空间不够，${id === 'song' ? '这首歌' : '有照片或视频'}没存下来，关掉网页就要重新选。可以点“项目”里的“保存成文件”。`,
    1
  );
});
$('undo').onclick = () => travel(-1);
$('redo').onclick = () => travel(1);
/* 小菜单贴着按钮打开 */
for (const [b, m] of [
  ['tapBtn', 'mTap'],
  ['optBtn', 'mOpt'],
  ['prjBtn', 'mPrj'],
  ['ratBtn', 'mRat']
])
  $(m).addEventListener('toggle', e => {
    if (e.newState !== 'open') return;
    const q = $(b).getBoundingClientRect(),
      z = $(m).getBoundingClientRect();
    $(m).style.left = clamp(q.left, 8, innerWidth - z.width - 8) + 'px';
    $(m).style.top = (q.top - z.height - 6 > 8 ? q.top - z.height - 6 : q.bottom + 6) + 'px';
  });
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
