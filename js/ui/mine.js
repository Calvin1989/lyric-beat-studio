/* 首页上的“我的项目”：每个项目一张卡片，点开接着做，右边的“⋯”里改名、复制、保存、删除。
   一个项目都没有时，换成样片和一句介绍 */
const dayOf = t => {
  const d = new Date(t),
    same = d.toDateString() === new Date().toDateString();
  return `${same ? '今天' : `${d.getMonth() + 1} 月 ${d.getDate()} 日`} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const FIRST = 8; /* 先放几个，多的点一下再出来 */
let mineAll = false,
  mineNo = 0,
  taking = false,
  cardAt = null; /* “⋯”开着的是哪一个 { p, card } */
async function mineForm() {
  if (page !== 'home') return;
  const me = ++mineNo,
    A = await projects();
  if (me !== mineNo) return;
  const any = A.length > 0,
    v = $('heroV');
  $('mine').hidden = !any;
  $('hero').hidden = any;
  /* 别的页左上角回到这里：头一回来的人还没有项目，不说“我的项目” */
  setIcon($('homeT'), 'back', any ? '我的项目' : '首页', false);
  /* 这几个按钮只有一份，放到看得见的那边 */
  $(any ? 'mkB' : 'mkA').append($('mk'));
  $(any ? 'demoB' : 'demoA').append($('demoBtn'));
  /* 样片只在看得到的时候放；关掉了动画的，就停在第一帧 */
  if (!any && !calm.matches) shotsIn.then(() => page === 'home' && !$('hero').hidden && v.play().catch(() => {}));
  else v.pause();
  $('mineL').replaceChildren(...(mineAll ? A : A.slice(0, FIRST)).map(card));
  $('mineMore').hidden = mineAll || A.length <= FIRST;
  $('mineMore').textContent = `显示全部 ${A.length} 个`;
}
function card(p) {
  const d = mk('div', 'prj'),
    open = mk('button', 'cd'),
    i = mk('i'),
    m = mk('button', 'quiet', '⋯');
  if (/^data:image\/jpeg;base64,/.test(p.pic || '')) i.style.backgroundImage = `url(${p.pic})`;
  open.append(i, mk('b', '', p.name), mk('small', '', `${p.n ? p.n + ' 句' : '还没放歌词'}，${dayOf(p.at)}`));
  open.title = p.name;
  open.onclick = () => openMine(p);
  m.setAttribute('aria-label', `“${p.name}”的菜单`);
  m.setAttribute('popovertarget', 'mCard');
  m.onclick = () => (cardAt = { p, card: d });
  d.append(open, m);
  return d;
}
async function openMine(p) {
  if (busy || taking) return;
  if (p.id === NOW) {
    go(p.n && buf ? 'edit' : 'song');
    return;
  }
  taking = true;
  say(`正在打开“${p.name}”……`, 1);
  await leaveFor(() => takeDown(p.id));
  taking = false;
}
const cardDo = fn => () => {
  $('mCard').hidePopover();
  if (cardAt && !busy) fn(cardAt.p, cardAt.card);
};
/* 改名：就在名字那里改。回车或者点别处存下，Esc 不改了 */
$('mcName').onclick = cardDo((p, d) => {
  const e = mk('input');
  let done = false;
  e.type = 'text';
  e.maxLength = 60;
  e.value = p.name;
  e.setAttribute('aria-label', '项目名');
  const end = async ok => {
    if (done) return;
    done = true;
    const v = e.value.trim();
    if (ok && v && v !== p.name) await nameRec(p.id, v);
    mineForm();
  };
  e.onblur = () => end(true);
  e.onkeydown = q => {
    if (q.isComposing) return;
    if (q.key === 'Enter') end(true);
    else if (q.key === 'Escape') end(false);
  };
  d.append(e);
  e.focus();
  e.select();
});
$('mcCopy').onclick = cardDo(async p => {
  if (!(await copyRec(p.id))) say('浏览器的空间不够，没有复制成功。', 1);
});
$('mcSave').onclick = cardDo(p => saveProject(p.id));
$('mcDel').onclick = cardDo(async p => {
  const id = await dropRec(p.id);
  mineForm();
  if (id) say(`“${p.name}”删掉了。`, 1, ['撤销', () => bringBack(id)]);
  else askLose(`删除“${p.name}”？`, '浏览器的空间不够，这次删了就找不回来。', '删除', fresh);
});
$('mineMore').onclick = () => {
  mineAll = true;
  mineForm();
};
bus.on('shelf refresh', mineForm);
bus.on('step', p => {
  if (p === 'home') mineForm();
  else {
    mineAll = false;
    $('heroV').pause();
  }
});
