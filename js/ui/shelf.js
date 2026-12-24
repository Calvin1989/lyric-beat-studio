/* “我的项目”列表 */
const dayOf = t => {
  const d = new Date(t),
    p = n => pad(n),
    same = d.toDateString() === new Date().toDateString();
  return (same ? '今天' : `${d.getMonth() + 1} 月 ${d.getDate()} 日`) + ` ${p(d.getHours())}:${p(d.getMinutes())}`;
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
/* 开始页下面摆最近的几个 */
function recentForm(A) {
  $('recent').hidden = !A.length;
  $('shotsF').hidden = A.length > 0 || !!buf; /* 有做过的就不用再看样品了 */
  $('recAll').hidden = A.length < 5;
  $('recL').replaceChildren(
    ...A.slice(0, 4).map(p => {
      const b = mk('button');
      b.append(picOf(p), mk('b', '', p.name), mk('small', '', dayOf(p.at)));
      b.title = p.name;
      b.onclick = () => openShelf(p.id);
      return b;
    })
  );
}
async function shelfForm() {
  const A = await shelfList(),
    box_ = $('shelf');
  $('shelfN').textContent = A.length ? `收着 ${A.length} 个，点一下就能换过去` : '换歌、新建时，做过的会收在这里';
  recentForm(A);
  box_.textContent = '';
  if (!A.length) box_.append(mk('p', 'dim', '还没有。换一首歌或者新建时，正在做的会自动收进来。'));
  for (const p of A) {
    const d = mk('div', 'prj'),
      go = mk('button'),
      x = mk('button', 'quiet'),
      i = picOf(p),
      s = mk('span');
    s.append(mk('b', '', p.name), mk('small', '', `${p.n ? p.n + ' 句' : '歌词还没用上'} · ${dayOf(p.at)}`));
    go.append(i, s);
    go.onclick = () => openShelf(p.id);
    setIcon(x, 'del', `删除“${p.name}”`);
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
        setIcon(x, 'del', `删除“${p.name}”`);
      }, 4000);
    };
    d.append(go, x);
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
