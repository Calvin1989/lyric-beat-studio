/* 成片：歌词对好以后先看这里，不用懂编辑器也能换样子、导出。
   点“细调”打开编辑器，点“看成片”回来；它们是同一页，只是旁边摆的东西不一样 */
function setPlain(on) {
  if (S.plain === on || (on && tap)) return;
  S.plain = on;
  if (page !== 'edit') return;
  persist();
  plainForm();
  refreshState();
  outForm();
  doneForm();
  setFine();
  looksMove();
  bus.emit('side');
  paint();
}
const plainForm = () => $('app').classList.toggle('plain', S.plain && onWork());
bus.on('step refresh', plainForm);
/* 新做的歌。有句子还没有时间的，成片没法看，直接去编辑器 */
function showDone() {
  S.plain = show.length > 0 && S.lines.every(x => x.t != null);
  if (!S.plain) {
    openSide('list');
    return;
  }
  /* 停在第一句唱完的地方，一打开就看得到字，不是空的前奏 */
  cue(goodAt(show[0]));
  go('edit');
}
/* 回去接着做：上次看的是成片还是编辑器，就还是哪个 */
const toEdit = () => (S.plain || S.draft ? go('edit') : openSide('list'));
/* 按人声对准要不要先下载模型，多大。查一下要等一会儿，查到了再写上去 */
let estMB = 0;
async function estAsk() {
  const n = await modelMB(langsOf()).catch(() => 0);
  if (n === estMB) return;
  estMB = n;
  doneForm();
}
/* 没把握的地方说清楚，点一下就去改 */
function doneForm() {
  if (!S.plain || !onEdit()) return;
  const A = [];
  if (!working && !tuning && canHear() && estimatedIn(S.clip)) {
    estAsk();
    A.push([`每句的时间是准的，每个字是估的。想让字踩准，让它听一遍${estMB ? `（要先下载 ${estMB} MB）` : ''}`, '按人声对准', () => autoAlign()]);
  }
  const M = working ? [] : missNow();
  if (M.length)
    A.push([
      M.length > 1 ? `有 ${M.length} 处在唱，但没有歌词` : `${missText(M[0])} 在唱，但没有歌词`,
      '看看补什么',
      () => openMiss()
    ]);
  if (whole && S.seg && !S.demo)
    A.push([
      `现在做的是其中 ${Math.round(dur)} 秒`,
      '做成整首',
      () => {
        go('song');
        $('partS').lastElementChild.click();
      },
      1
    ]);
  if (bad.size)
    A.push([
      `${bad.size} 句可能要改一下`,
      '去看看',
      () => {
        const i = [...bad.keys()].find(i => show.some(s => s.i === i));
        if (i != null) openLine(i);
        else {
          openSide('list');
          if (!onlyBad) $('chkBtn').click();
        }
      }
    ]);
  $('doneN').replaceChildren(
    ...A.map(([t, b, fn, calm_]) => {
      const d = mk('div', calm_ ? 'calm' : ''),
        e = mk('button', '', b);
      e.onclick = fn;
      d.append(mk('span', '', t), e);
      return d;
    })
  );
}
bus.on('step state bad edited refresh range', doneForm);
bus.on('state', () => {
  $('doneH').textContent = S.demo ? '这是示例' : '做好了，看一遍';
  $('doneX').textContent = S.demo ? '用我的歌做一个' : '导出视频';
  $('demoP').hidden = !S.demo;
});
bus.on('job', (s, v) => {
  $('doneJ').hidden = !s;
  $('doneJ').children[0].value = v;
  $('doneJ').children[1].textContent = s ? jobText(s, v) + (tuning ? '，不用等它' : '') : '';
});
$('doneJ').lastElementChild.onclick = () => $('jobX').click();
bus.on('state step', () => {
  $('toDone').hidden = !onEdit() || S.plain || !ready() || !!tap;
  $('toDone').disabled = busy || working;
});
$('toDone').onclick = () => {
  flush();
  setPlain(true);
  $('done').scrollTop = 0;
};
/* 看示例时，最要紧的是换成自己的歌 */
$('doneX').onclick = () => (S.demo ? $('pickSong').click() : go('export'));
$('doneW').onclick = () => {
  go('export');
  setKind('whole');
};
$('doneE').onclick = () => openSide('list');
