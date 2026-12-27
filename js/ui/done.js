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
  if (!working && canHear() && estimatedIn(S.clip))
    A.push(['歌词文件只写了每句的时间，字的时间是估的', '按人声对准', () => autoAlign()]);
  const M = working ? [] : missNow();
  if (M.length)
    A.push([
      M.length > 1 ? `有 ${M.length} 处在唱，但没有歌词` : `${missText(M[0])} 在唱，但没有歌词`,
      '看看补什么',
      () => openMiss()
    ]);
  if (bad.size)
    A.push([
      `${bad.size} 句可能要改一下`,
      '去看看',
      () => {
        const i = [...bad.keys()].find(i => show.some(s => s.i === i));
        if (i != null) openFix(i);
        else {
          openSide('list');
          if (!onlyBad) $('chkBtn').click();
        }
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
bus.on('step state bad edited refresh range', doneForm);
bus.on('job', (s, v) => {
  $('doneJ').hidden = !s;
  $('doneJ').children[0].value = v;
  $('doneJ').children[1].textContent = s ? jobText(s, v) : '';
});
$('doneJ').lastElementChild.onclick = () => $('jobX').click();
bus.on('state step', () => {
  $('toDone').hidden = !onEdit() || S.plain || S.demo || !ready() || !!tap;
  $('toDone').disabled = busy || working;
});
$('toDone').onclick = () => {
  flush();
  setPlain(true);
  $('done').scrollTop = 0;
};
$('doneX').onclick = () => go('export');
$('doneO').onclick = () => $('bgNone').click();
$('doneP').onclick = () => $('fBg').click();
$('doneE').onclick = () => openSide('list');

/* 修一句的临时改动只用于预览。确认才写一次历史，取消还原原句。 */
let fixBase = null,
  fixSwap = false; /* 换成了听到的字，存下以后这一句要重新对时间 */
/* 没对上的句子：听到了别的就能换上，什么也没唱就能删掉 */
function hearForm() {
  const x = cur(),
    h = x.hear || '';
  $('fixHear').hidden = !x.weak;
  $('fixHear').firstElementChild.textContent = h ? `听到的是：${h}` : '这一句没听清。';
  $('fixUse').hidden = !h || $('fixText').value.trim() === h;
  $('fixDel').hidden = S.lines.length < 2;
}
function openFix(i) {
  if (!onEdit() || busy || working || tap || !show.some(s => s.i === i)) return;
  flush();
  stop();
  select(i);
  persist();
  setLinePreview(true);
  fixBase = structuredClone(cur());
  $('fixText').value = withBreaks(cur());
  $('fixNext').hidden = !bad.has(i);
  fixSwap = false;
  hearForm();
  $('toast').hidden = true;
  $('fixStatus').textContent = [exact(live_().t), ...badOf(i).map(k => WHY[k][0])].join(' · ');
  if (!$('dFix').open) $('dFix').showModal();
}
function fixWords() {
  const v = $('fixText').value.trim();
  if (!v) {
    $('fixStatus').textContent = '请保留歌词。删除整句请到细调。';
    return false;
  }
  if (v !== withBreaks(cur())) {
    const {text,br} = takeBreaks(v);
    freeze();
    setText(text, br);
    thaw();
    paint();
  }
  return true;
}
function resetFix() {
  stop();
  S.lines[sel] = structuredClone(fixBase);
  $('fixText').value = withBreaks(cur());
  build();
  seek(live_().t + 0.001);
  $('fixStatus').textContent = exact(live_().t);
}
function endFix(action) {
  if (!fixBase) return;
  if (action === 'cancel') resetFix();
  else if (!fixWords()) return;
  stop();
  const changed = JSON.stringify(cur()) !== JSON.stringify(fixBase),
    again = fixSwap && changed && action !== 'cancel' ? sel : -1;
  fixBase = null;
  setLinePreview(false);
  $('dFix').close();
  if (changed) {
    bus.emit('words');
    bus.emit('settled');
    after();
  }
  if (again >= 0 && action !== 'tap' && action !== 'all') {
    /* 字换过了，按新的字重新找它在哪；找完接着看下一处 */
    autoAlign(null, new Set([again]), true).then(() => action === 'next' && !working && bad.size && openFix([...bad.keys()].find(i => i > again) ?? [...bad.keys()][0]));
    return;
  }
  if (action === 'next') {
    passLine(false);
    const I = [...bad.keys()].filter(i => i !== sel && show.some(s => s.i === i));
    if (I.length) {
      openFix(I.find(i => i > sel) ?? I[0]);
      hearLine();
      return;
    }
    say(bad.size ? '其余问题请在细调里查看。' : '已看完待核对的句子。');
  } else if (action === 'tap') tapOne();
  else if (action === 'all') openTwo();
  else if (changed) hearLine();
  else paint();
}
$('fixNow').onclick = () => openFix((lineAt(now()) || show[0]).i);
$('fixUndo').onclick = () => {
  fixSwap = false;
  resetFix();
  hearForm();
};
$('fixUse').onclick = () => {
  $('fixText').value = cur().hear;
  fixSwap = true;
  $('fixUse').hidden = true;
  $('fixStatus').textContent = '换上了，听一遍，有错字就改。存下以后会重新对这一句的时间。';
};
$('fixDel').onclick = () => {
  stop();
  fixBase = null;
  setLinePreview(false);
  $('dFix').close();
  dropLines([sel]);
  after();
  bus.emit('words');
  say('删掉了 1 句。', 1, ['撤销', () => travel(-1)]);
};
$('fixPlay').onclick = () => playing ? stop() : fixWords() && hearLine();
bus.on('play', () => { $('fixPlay').textContent = playing ? '停止' : '重听'; });
for (const [id, d] of [['fixEarly', -0.1], ['fixLate', 0.1]]) $(id).onclick = () => {
  if (!fixWords()) return;
  stop();
  if (!moveSingle(sel,d)) {
    $('fixStatus').textContent = '已到相邻歌词或歌曲边界，未移动。';
    return;
  }
  build();
  $('fixStatus').textContent = exact(live_().t);
  hearLine();
};
for (const [id, action] of [['fixNext','next'],['fixTap','tap'],['fixSave','save'],['fixCancel','cancel'],['fixAll','all']])
  $(id).onclick = () => endFix(action);
$('dFix').oncancel = e => { e.preventDefault(); endFix('cancel'); };
$('onlySubs').onclick = () => {
  if (!canGo('export')) return;
  go('export');
  setKind('sub');
};
bus.on('state step', () => {
  for (const id of ['pickPart','onlySubs','fixNow']) $(id).disabled = busy || !canGo('export');
});

bus.on('step side refresh edited look', () => {
  $('ktvTools').hidden = S.mode !== 'ktv';
  if (S.mode === 'ktv') $('ktvSource').textContent = '当前音源：' + S.file + '。换伴奏会另存原项目，新项目的所有版本共用伴奏。';
});
$('ktvSwap').onclick = () => $('swapBtn').click();
$('ktvSync').onclick = () => openTwo();
