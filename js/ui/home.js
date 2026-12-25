/* 首页：做好的样片、最近的项目、从模板开始。还有“我的项目”那个完整的列表 */
let wantTpl = ''; /* 从哪套模板开始的。没选就按歌词推荐 */
for (const T of TEMPLATES) {
  const b = mk('button', 'cd'),
    i = mk('img');
  i.src = `img/${T.id}.webp`;
  i.alt = '';
  i.width = 480;
  i.height = 270;
  i.loading = 'lazy';
  b.append(i, mk('b', '', T.n), mk('small', '', T.use));
  b.onclick = () => {
    wantTpl = T.id;
    $('fSong').click();
  };
  $('shots').append(b);
}
$('pickSong').onclick = () => {
  wantTpl = '';
  $('fSong').click();
};
/* 样片只在看得到首页的时候放；关掉了动画的，就停在第一帧 */
bus.on('step', p => {
  const v = $('heroV');
  if (p === 'home' && !calm.matches) v.play().catch(() => {});
  else v.pause();
});
const dayOf = t => {
  const d = new Date(t),
    same = d.toDateString() === new Date().toDateString();
  return `${same ? '今天' : `${d.getMonth() + 1} 月 ${d.getDate()} 日`} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
let shelfBusy = false;
async function openShelf(id) {
  if (busy || shelfBusy) return;
  shelfBusy = true;
  $('dShelf').close();
  say('正在打开项目……', 1);
  if (!(await takeDown(id))) say('没有换成功，现在的项目没有动。可以先“保存成文件”，再试一次。', 1);
  shelfBusy = false;
}
const picOf = p => {
  const i = mk('i');
  if (/^data:image\/jpeg;base64,/.test(p.pic || '')) i.style.backgroundImage = `url(${p.pic})`;
  return i;
};
/* 正在做的那个也摆在最近的项目里，排第一 */
const mineNow = () => (buf && !S.demo && S.lines.length ? [{ name: nameOf(S), pic: snapshot(), now: true }] : []);
function recentForm(A) {
  const L = [...mineNow(), ...A];
  $('recent').hidden = !L.length;
  $('recAll').hidden = L.length < 5;
  $('recL').replaceChildren(
    ...L.slice(0, 4).map(p => {
      const b = mk('button', 'cd');
      b.append(picOf(p), mk('b', '', p.name), mk('small', '', p.now ? '正在做，点开接着改' : dayOf(p.at)));
      b.title = p.name;
      b.onclick = () => (p.now ? go('edit') : openShelf(p.id));
      return b;
    })
  );
}
async function shelfForm() {
  const A = await shelfList(),
    box_ = $('shelf');
  $('shelfN').textContent = A.length ? `收着 ${A.length} 个，点一下就能换过去` : '换歌、新建时，做过的会收在这里';
  if (page === 'home') recentForm(A);
  box_.textContent = '';
  if (!A.length) box_.append(mk('p', 'dim', '还没有。换一首歌或者新建时，正在做的会自动收进来。'));
  for (const p of A) {
    const d = mk('div', 'prj'),
      open = mk('button'),
      x = mk('button', 'quiet'),
      s = mk('span'),
      bin = () => setIcon(x, 'del', `删除“${p.name}”`);
    s.append(mk('b', '', p.name), mk('small', '', `${p.n ? p.n + ' 句' : '歌词还没用上'}，${dayOf(p.at)}`));
    open.append(picOf(p), s);
    open.onclick = () => openShelf(p.id);
    bin();
    /* 删了找不回来，所以要点两下 */
    x.onclick = () => {
      if (x.dataset.sure) {
        throwAway(p.id);
        return;
      }
      x.dataset.sure = 1;
      x.textContent = '确定删除？';
      setTimeout(() => {
        if (!x.isConnected) return;
        delete x.dataset.sure;
        bin();
      }, 4000);
    };
    d.append(open, x);
    box_.append(d);
  }
}
$('shelfBtn').onclick =
  $('recAll').onclick =
  $('shelfGo').onclick =
    () => {
      $('mPrj').hidePopover();
      shelfForm();
      $('dShelf').showModal();
    };
$('mPrj').addEventListener('toggle', e => e.newState === 'open' && shelfForm());
bus.on('shelf', shelfForm);
bus.on('step', p => p === 'home' && shelfForm());
/* 示例 */
$('demoBtn').onclick = async () => {
  $('demoBtn').disabled = true;
  const ok = await openDemo().catch(() => false);
  $('demoBtn').disabled = false;
  if (!ok) return;
  openSide('list');
  start(0);
};
/* 退出示例：回到首页，自己的歌原样放回来 */
async function quitDemo() {
  if (busy) return;
  await leaveDemo();
  go('home');
}
$('demoX').onclick = quitDemo;
bus.on('leave', quitDemo);
bus.on('state', () => ($('demoX').hidden = !S.demo));
