/* 整首歌一起校准：听开头一句按一下，听结尾一句再按一下，中间的按比例拉匀。
   只按一处，就是整首歌一起往前或往后挪 */
let two = null; /* { at: [开头按在几秒, 结尾按在几秒], on 正在听哪一处 } */
const twoLine = k => show[+$(k ? 'twoB' : 'twoA').value];
function openTwo(note = '') {
  if (busy || tap || working || S.demo || !show.length) return;
  flush();
  stop();
  two = { at: [null, null], on: -1 };
  for (const [id, n] of [
    ['twoA', 0],
    ['twoB', show.length - 1]
  ]) {
    $(id).replaceChildren(
      ...show.map((s, k) => {
        const o = mk('option', '', `${fmt(s.t)}  ${S.lines[s.i].text}`);
        o.value = k;
        return o;
      })
    );
    $(id).value = n;
  }
  $('twoN').textContent = note || '歌词整体早了、晚了，或者越到后面越不准，用这个。';
  twoForm();
  $('dTwo').showModal();
}
const lateBy = k => two.at[k] - twoLine(k).t,
  sayLate = d => (Math.abs(d) < 0.05 ? '很准' : `歌词${d > 0 ? '早' : '晚'}了 ${Math.abs(d).toFixed(2)} 秒`);
function twoForm() {
  if (!two) return;
  const [a, b] = two.at;
  for (const k of [0, 1]) {
    $(k ? 'twoBt' : 'twoAt').textContent = two.at[k] != null ? sayLate(lateBy(k)) : '';
    setIcon($(k ? 'twoBp' : 'twoAp'), two.on === k ? 'pause' : 'play', two.on === k ? '停下' : '听', false);
  }
  $('twoHit').disabled = two.on < 0;
  $('twoHit').textContent = two.on < 0 ? '先点上面的“听”' : `唱到“${toks(S.lines[twoLine(two.on).i].text)[0]?.w || ''}”时，按这里或空格`;
  $('twoOk').disabled = (a == null && b == null) || !twoMap();
  $('twoOk').textContent = a != null && b != null ? '把整首歌拉匀' : '整首歌一起挪';
}
/* 旧时间换算成新时间。两处离得太近、或者算出来快慢差得离谱，就不能用 */
function twoMap() {
  const [a, b] = two.at;
  if (a == null || b == null) {
    const d = lateBy(a == null ? 1 : 0);
    return t => t + d;
  }
  const p = twoLine(0).t,
    q = twoLine(1).t,
    k = (b - a) / (q - p);
  return q - p > 5 && k > 0.5 && k < 2 ? t => a + (t - p) * k : null;
}
function twoPlay(k) {
  if (two.on === k) {
    stop();
    return;
  }
  setRate(1);
  $('rate').value = '1';
  start(Math.max(0, twoLine(k).t - 5)).then(() => {
    if (!two) return;
    two.on = k;
    twoForm();
  });
}
function twoHit() {
  if (!two || two.on < 0 || !playing) return;
  const k = two.on;
  two.at[k] = Math.max(0, now() - lag);
  stop();
  twoForm();
  if (two.at[1 - k] == null) $(k ? 'twoAp' : 'twoBp').focus();
  else $('twoOk').focus();
}
$('twoAp').onclick = () => twoPlay(0);
$('twoBp').onclick = () => twoPlay(1);
$('twoHit').onclick = twoHit;
for (const [id, k] of [
  ['twoA', 0],
  ['twoB', 1]
])
  $(id).onchange = () => {
    stop();
    two.at[k] = null;
    twoForm();
  };
bus.on('play', () => {
  if (!two || playing) return;
  two.on = -1;
  twoForm();
});
$('dTwo').addEventListener('keydown', e => {
  if (e.code !== 'Space' || !two || two.on < 0) return;
  e.preventDefault();
  if (!e.repeat) twoHit();
});
$('dTwo').addEventListener('keyup', e => e.code === 'Space' && e.preventDefault());
$('dTwo').addEventListener('close', () => {
  stop();
  two = null;
});
$('twoOk').onclick = () => {
  const f = twoMap(),
    both = two.at.every(t => t != null);
  if (!f) return;
  $('dTwo').close();
  keepPast('整首校准之前');
  mapTimes(f);
  after();
  bus.emit('times');
  say(both ? '整首歌已经拉匀，听听看。不满意点“撤销”。' : '整首歌已经一起挪好，听听看。不满意点“撤销”。', 1);
  if (page !== 'lyrics') go('lyrics');
  start(Math.max(0, show[0].t - 1));
};
$('twoBtn').onclick = () => {
  $('mTap').hidePopover();
  openTwo();
};
