/* 外壳：四个步骤、提示、菜单、撤销按钮。每一步的内容在各自的文件里 */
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
/* 换步骤。前面的没做完，后面的点不动 */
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
    arrive(n, n > old ? 1 : -1);
  }
  requestAnimationFrame(paint);
}
/* 换到这一步时，新面板从前进或后退的方向进来 */
function arrive(n, way) {
  if (n === 1) enter(document.querySelector('.card'), { x: -28 });
  else if (n === 2) enter($('left'), { x: -way * 28 });
  else enter($(n === 3 ? 'look' : 'exp'), { x: 28 });
  if (n === 3) enter($('secs'), { y: 18, delay: 60 });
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
$('toExp').onclick = () => goStep(4);
bus.on('state', () => {
  for (const b of $('steps').querySelectorAll('button')) {
    const n = +b.dataset.s;
    if (n === stepNo) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
    b.classList.toggle('done', n < stepNo);
    b.disabled = busy || (n > 1 && (!buf || !S.lines.length)) || (n > 2 && (!ready() || working));
  }
  $('app').classList.toggle('busy', busy);
});
for (const b of $('steps').querySelectorAll('button'))
  b.onclick = () => b.getAttribute('aria-current') || goStep(+b.dataset.s); /* 点现在这一步什么也不做，正在填的东西不会没 */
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
  ['ratBtn', 'mRat'],
  ['styBtn', 'mSty']
])
  $(m).addEventListener('toggle', e => {
    if (e.newState !== 'open') return;
    const q = $(b).getBoundingClientRect(),
      z = $(m).getBoundingClientRect();
    $(m).style.left = clamp(q.left, 8, innerWidth - z.width - 8) + 'px';
    $(m).style.top = (q.top - z.height - 6 > 8 ? q.top - z.height - 6 : q.bottom + 6) + 'px';
  });
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
/* 会换掉当前内容的操作：先把手上的收进“我的项目”，收好了直接换；浏览器存不下才问 */
let onNew = null;
async function confirmNew(title_, go, fn) {
  await leaveDemo();
  const typed = !!$('lyr').value.trim(),
    mine = !S.demo && buf && S.lines.length;
  if (mine && (await park())) {
    fn();
    say('刚才那首收进了“项目”里的“我的项目”。', 1);
    return;
  }
  if (!mine && !dirty() && !typed) {
    fn();
    return;
  }
  $('nT').textContent = title_;
  $('newGo').textContent = go;
  onNew = fn;
  $('dNew').showModal();
}
const askOpen = f => confirmNew('打开另一个项目？', '打开并替换', () => openProject(f));
$('newBtn').onclick = () => {
  $('mPrj').hidePopover();
  if (busy) return;
  confirmNew('新建项目？', '清空并新建', () => {
    fresh();
    $('lyr').value = '';
    goStep(1);
  });
};
$('newGo').onclick = () => {
  $('dNew').close();
  const f = onNew;
  onNew = null;
  f && f();
};
$('nSave').onclick = async () => {
  $('dNew').close();
  await saveProject();
};
$('prjSave').onclick = () => {
  $('mPrj').hidePopover();
  saveProject();
};
$('prjOpen').onclick = () => {
  $('mPrj').hidePopover();
  $('fPrj').click();
};
$('fPrj').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) askOpen(f);
};
