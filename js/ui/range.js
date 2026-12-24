/* 导出多长：整首歌，或者从哪一句到哪一句。黄色的那一段在播放条上，也能直接拖 */
let useClip = false,
  clen = 30;
const range = () => (useClip && S.clip ? [S.clip.a, S.clip.b] : [0, dur]);
let optKey = '';
function rangeForm() {
  press($('rgAll'), !useClip);
  press($('rgClip'), useClip);
  $('rgAll').textContent = `整首歌 ${fmt(dur)}`;
  $('clipF').hidden = !useClip;
  for (const b of $('clen').children) press(b, +b.dataset.v === clen);
  if (!useClip || !S.clip || !show.length) return;
  const k = JSON.stringify(show.map(s => [fmt(s.t), S.lines[s.i].text]));
  if (k !== optKey) {
    optKey = k;
    for (const id of ['cFrom', 'cTo'])
      $(id).replaceChildren(
        ...show.map((s, n) => {
          const o = mk('option', '', `${fmt(s.t)}  ${S.lines[s.i].text}`);
          o.value = n;
          return o;
        })
      );
  }
  const [i, j] = clipLines(S.clip);
  $('cFrom').value = i;
  $('cTo').value = j;
  [...$('cTo').options].forEach((o, n) => (o.disabled = n < i));
  $('clipLen').textContent = `${fmt(S.clip.a)} 到 ${fmt(S.clip.b)}，${Math.round(S.clip.b - S.clip.a)} 秒`;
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
$('rgAll').onclick = () => setRange(null);
$('rgClip').onclick = () => {
  if (!useClip) setRange(pickClip(clen));
};
$('cFrom').onchange = e => {
  const i = +e.target.value;
  setRange(clipOf(i, Math.max(i, +$('cTo').value)));
};
$('cTo').onchange = e => {
  const j = +e.target.value;
  setRange(clipOf(Math.min(j, +$('cFrom').value), j));
};
for (const b of $('clen').children)
  b.onclick = () => {
    clen = +b.dataset.v;
    setRange(pickClip(clen));
  };
$('cHear').onclick = () => (playing ? stop() : S.clip && start(S.clip.a, S.clip.b, S.clip.a));
bus.on('play', () => setIcon($('cHear'), playing ? 'pause' : 'play', playing ? '停下' : '听这一段', false));
bus.on('step refresh', () => (useClip = !!S.clip));
bus.on('step clip range refresh', () => page === 'export' && rangeForm());
