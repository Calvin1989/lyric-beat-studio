/* 在唱、歌词里却没有的地方：一处一处给人看，听一听，补上，或者说不是歌词。成片页、歌词列表、导出三处都从这里开 */
let missAt = null;
/* b 是最后一个字开口的时间，多算一秒才唱完 */
const missText = m => `${fmt(m.a + S.off)} 到 ${fmt(Math.min(dur, m.b + S.off + 1))}`;
function openMiss(m = missNow()[0]) {
  if (!m || !onEdit() || busy || working || tap) return;
  flush();
  stop();
  missAt = m;
  const n = missNow().length;
  $('missWhen').textContent = missText(m) + (n > 1 ? `，一共有 ${n} 处` : '');
  $('missX').value = m.L.map(x => x.text).join('\n');
  $('missX').rows = clamp(m.L.length + 1, 3, 9);
  $('missN').textContent =
    m.p < 0.55
      ? '这里听得不清楚，多半要改几个字。要是哼唱、和声，就点“不是歌词”。'
      : m.L.every(x => x.ok)
        ? '和前面唱过的一样，用的就是你贴的那几句。'
        : '下面是听到的，可能有错字，听一遍改好再补。一句一行。';
  seek(m.a + S.off);
  if (!$('dMiss').open) $('dMiss').showModal();
}
const missShut = () => {
  stop();
  missAt = null;
  $('dMiss').close();
};
$('missPlay').onclick = () =>
  playing ? stop() : missAt && start(Math.max(0, missAt.a + S.off - 0.3), Math.min(dur, missAt.b + S.off + 0.8));
bus.on('play', () => ($('missPlay').textContent = playing ? '停下' : '听一听'));
$('missNo').onclick = () => {
  missAt.no = 1;
  missShut();
  after();
  if (missNow().length) openMiss();
};
$('missLater').onclick = missShut;
$('dMiss').oncancel = e => {
  e.preventDefault();
  missShut();
};
$('missYes').onclick = async () => {
  const was = S.lines.length,
    redo = fillMiss(missAt, $('missX').value);
  if (!redo) {
    $('missN').textContent = '还没有写歌词。要是这里不用配字，点“不是歌词”。';
    return;
  }
  missShut();
  setSel(-1);
  build();
  bus.emit('settled');
  build();
  refresh();
  commit();
  bus.emit('words');
  const n = S.lines.length - was;
  await autoAlign(null, redo, true);
  if (working) return;
  if (missNow().length) openMiss();
  else say(`补上了 ${n} 句，听一遍看看准不准。不满意可以撤销。`);
};
