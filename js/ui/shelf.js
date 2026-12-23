/* “我的项目”列表 */
const dayOf = t => {
  const d = new Date(t),
    p = n => pad(n),
    same = d.toDateString() === new Date().toDateString();
  return (same ? '今天' : `${d.getMonth() + 1} 月 ${d.getDate()} 日`) + ` ${p(d.getHours())}:${p(d.getMinutes())}`;
};
let shelfBusy = false;
async function shelfForm() {
  const A = await shelfList(),
    box_ = $('shelf');
  $('shelfN').textContent = A.length ? `收着 ${A.length} 个，点一下就能换过去` : '换歌、新建时，做过的会收在这里';
  $('shelf1').hidden = !A.length;
  $('shelf1').textContent = `我的项目（${A.length}）`;
  box_.textContent = '';
  if (!A.length) box_.append(mk('p', 'dim', '还没有。换一首歌或者新建时，正在做的会自动收进来。'));
  for (const p of A) {
    const d = mk('div', 'prj'),
      go = mk('button'),
      x = mk('button', 'quiet'),
      i = mk('i'),
      s = mk('span');
    if (/^data:image\/jpeg;base64,/.test(p.pic || '')) i.style.backgroundImage = `url(${p.pic})`;
    s.append(mk('b', '', p.name), mk('small', '', `${p.n} 句 · ${dayOf(p.at)}`));
    go.append(i, s);
    go.onclick = async () => {
      if (busy || shelfBusy) return;
      shelfBusy = true;
      $('dShelf').close();
      say('正在打开项目……', 1);
      if (!(await takeDown(p.id))) say('没有换成功，现在的项目没有动。可以先“保存成文件”，再试一次。', 1);
      shelfBusy = false;
    };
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
$('shelfBtn').onclick = $('shelf1').onclick = () => {
  $('mPrj').hidePopover();
  shelfForm();
  $('dShelf').showModal();
};
$('mPrj').addEventListener('toggle', e => e.newState === 'open' && shelfForm());
bus.on('shelf', shelfForm);
bus.on('step', n => n === 1 && shelfForm());
