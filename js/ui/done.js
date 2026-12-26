/* 成片：歌词对好以后先看这里，不用懂编辑器也能换样子、导出。
   点“细调”才打开编辑器，以后这个项目就一直是编辑器；它们是同一页，只是旁边摆的东西不一样 */
function setPlain(on) {
  if (S.plain === on) return;
  S.plain = on;
  if (page !== 'edit') return;
  persist();
  plainForm();
  setFine();
  /* 模板的小图搬到看得见的那一边 */
  $(on ? 'doneT' : 'tplBox').append($('tpls'));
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
/* 没把握的地方说清楚，点一下就去改 */
function doneForm() {
  if (!S.plain || !onEdit()) return;
  $('doneO').hidden = !S.lines.some(x => x.bg);
  const A = [];
  if (!working && S.est && canHear() && S.lines.some(x => !x.heard))
    A.push(['歌词文件只写了每句的时间，字的时间是估的', '按人声对准', () => autoAlign()]);
  if (bad.size)
    A.push([
      `${bad.size} 句可能要改一下`,
      '去看看',
      () => {
        openSide('list');
        if (!onlyBad) $('chkBtn').click();
      }
    ]);
  $('doneN').replaceChildren(
    ...A.map(([t, b, fn]) => {
      const d = mk('div'),
        e = mk('button', '', b);
      e.onclick = fn;
      d.append(mk('span', '', t), e);
      return d;
    })
  );
}
bus.on('step state bad edited', doneForm);
bus.on('job', (s, v) => {
  $('doneJ').hidden = !s;
  $('doneJ').children[0].value = v;
  $('doneJ').children[1].textContent = s ? jobText(s, v) : '';
});
$('doneJ').lastElementChild.onclick = () => $('jobX').click();
$('doneX').onclick = () => go('export');
$('doneO').onclick = () => $('bgNone').click();
$('doneP').onclick = () => $('fBg').click();
$('doneE').onclick = () => openSide('list');
