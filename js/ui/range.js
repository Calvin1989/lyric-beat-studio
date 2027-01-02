/* 导出多长：整首歌，或者从哪一句到哪一句。黄色的那一段在播放条上，也能直接拖 */
let useClip = false,
  clen = 0; /* 用的是自动选的哪一档；自己动过就是 0，哪一档都不亮 */
/* 导出这里的时间一律写到百分之一秒，加减对得上 */
const exact = t => fmt(t + 0.0001) + '.' + pad(Math.floor(((t + 0.0001) % 1) * 100));
const range = () => (useClip && S.clip ? [S.clip.a, S.clip.b] : [0, dur]);
let optKey = '';
function rangeForm() {
  /* 放歌时已经只取了一段的，这里不再问一遍，只说做的是哪段、去哪儿改 */
  const cut = !!S.seg && !S.clip && S.outs.length < 2;
  $('rgS').hidden = cut;
  $('rgSeg').hidden = !cut;
  if (cut) $('rgSeg').firstElementChild.textContent = `做的是这首歌里的 ${Math.round(dur)} 秒。`;
  press($('rgAll'), !useClip);
  press($('rgClip'), useClip);
  $('rgAll').textContent = `${S.seg ? '整段' : '整首歌'} ${fmt(dur)}`;
  $('clipF').hidden = !useClip;
  for (const b of $('clen').children) press(b, +b.dataset.v === clen);
  if (!useClip || !S.clip || !show.length) return;
  const k = JSON.stringify(show.map(s => [fmt(s.t), S.lines[s.i].text]));
  if (k !== optKey) {
    optKey = k;
    for (const id of ['cFrom', 'cTo']) $(id).replaceChildren(...lineOpts());
  }
  const [i, j] = clipLines(S.clip);
  $('cFrom').value = i;
  $('cTo').value = j;
  [...$('cTo').options].forEach((o, n) => (o.disabled = n < i));
  $('clipLen').textContent = `${exact(S.clip.a)} – ${exact(S.clip.b)}，共 ${(S.clip.b - S.clip.a).toFixed(2)} 秒`;
}
/* 换了范围：记下来，预览跳到开头，之前导好的那份作废 */
function setRange(c) {
  stop();
  useClip = !!c;
  S.clip = c;
  commit();
  if (c) seek(Math.min(c.b, c.a + 1.5));
  bus.emit('range');
}
$('rgSeg').lastElementChild.onclick = () => go('song');
$('rgAll').onclick = () => setRange(null);
$('rgClip').onclick = () => {
  if (useClip) return;
  clen = 30;
  setRange(pickClip(clen));
};
$('cFrom').onchange = e => {
  const i = +e.target.value;
  clen = 0;
  setRange(clipOf(i, Math.max(i, +$('cTo').value)));
};
$('cTo').onchange = e => {
  const j = +e.target.value;
  clen = 0;
  setRange(clipOf(Math.min(j, +$('cFrom').value), j));
};
for (const b of $('clen').children)
  b.onclick = () => {
    clen = +b.dataset.v;
    setRange(pickClip(clen));
  };
$('cHear').onclick = () => (playing ? stop() : S.clip && start(S.clip.a, S.clip.b, S.clip.a));
bus.on('play', () => setIcon($('cHear'), playing ? 'pause' : 'play', playing ? '停下' : '听这一段', false));
bus.on('clip', () => (clen = 0));
bus.on('step refresh', () => (useClip = !!S.clip));
bus.on('step clip range refresh', () => page === 'export' && rangeForm());

