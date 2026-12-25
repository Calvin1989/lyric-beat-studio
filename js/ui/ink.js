/* 颜色、描边、大小、字体。右边两个标签共用这一组控件：开着“整个视频”改的是整首，
   开着“选中的歌词”只改那几句，用到本句、本段还是全部副歌，在上面选，见 aim.js */
const inkWhole = () => $('props').dataset.tab === 'video',
  /* 选的是全部副歌，可现在这一句不是副歌，就只改本句或本段 */
  inkTo = () => (cur()?.cho ? reachOf('ink') : reach_),
  inkLines = () => linesOf(inkTo());
/* 现在是什么样：这一句自己定的，没定的看整首的 */
const inkGet = k => (inkWhole() ? null : cur()?.ink?.[k]) ?? { ...S.ink, f: S.font, z: S.zh || 0 }[k];
/* v 不给，就是这一句不单独定了，跟着整首 */
function setInk(k, v) {
  if (!inkWhole())
    for (const x of inkLines()) {
      const o = { ...x.ink, [k]: v };
      if (v === undefined) delete o[k];
      if (Object.keys(o).length) x.ink = o;
      else delete x.ink;
    }
  else if (k === 'f') S.font = v ?? null;
  else if (k === 'z') S.zh = v;
  else S.ink[k] = v ?? '';
}
/* 拖颜色、拖大小时预览跟着变，松手才记一步 */
const inkLive = (id, set) => {
  $(id).oninput = e => {
    set(e.target.value);
    cache.clear();
    paint();
  };
  $(id).onchange = inkDone;
};
function inkDone() {
  cache.clear();
  after();
  bus.emit('look');
}
const inkClick = (id, fn) =>
  ($(id).onclick = () => {
    melt();
    fn();
    inkDone();
  });
inkLive('inkC', v => setInk('c', v));
inkLive('rimC', v => setInk('o', v));
inkLive('rimW', v => {
  setInk('w', +v);
  if (!inkGet('o')) setInk('o', $('rimC').value);
});
inkLive('padC', v => setInk('b', v));
inkLive('padO', v => {
  setInk('d', +v);
  if (!inkGet('b')) setInk('b', $('padC').value);
});
inkLive('inkS', v => {
  setInk('s', +v);
  $('inkSv').textContent = Math.round(v * 100) + '%';
});
inkClick('inkNo', () => setInk('c'));
/* 整首有描边、底框，这一句不要，也要记下来 */
for (const [id, k] of [
  ['rimNo', 'o'],
  ['padNo', 'b']
])
  inkClick(id, () => setInk(k, !inkWhole() && S.ink[k] ? '' : undefined));
/* 字体 */
async function setFont(k, v) {
  setInk(k, v);
  if (inkWhole()) S.own = null;
  await loadFonts();
  relook();
  showOff();
}
[['', ''], ...FONT_ZH.map((n, i) => [i, n])].forEach(([v, n]) => {
  const b = mk('button', 'tile ft'),
    e = mk('em', '', v === '' ? 'Auto' : 'Lyrics');
  if (v !== '') {
    e.style.fontFamily = F[v].f;
    e.style.fontWeight = F[v].w;
    if (F[v].s) e.style.fontStyle = 'italic';
  }
  b.dataset.v = v;
  b.append(e, mk('span', '', n));
  b.onclick = () => setFont('f', v === '' ? undefined : v);
  $('fonts').append(b);
});
ZH.forEach((z, i) => {
  const b = mk('button', 'tile ft'),
    e = mk('em', '', '歌词');
  e.style.fontFamily = z.f;
  e.style.fontWeight = z.w;
  b.dataset.v = i;
  b.append(e, mk('span', '', z.n));
  b.onclick = () => setFont('z', !inkWhole() && !S.own && i === (S.zh || 0) ? undefined : i);
  $('zhs').append(b);
});
/* 换标签：这组控件搬过去 */
function inkMove(k) {
  const all = k === 'video';
  $(all ? 'colAt' : 'inkAt').append($('inkCol'));
  $(all ? 'fontAt' : 'inkAt').append($('inkFont'));
  inkForm();
}
const inkClear = L => {
  for (const x of L) delete x.ink;
};
inkClick('inkOff', () => inkClear(inkLines()));
inkClick('inkAll', () => inkClear(S.lines));
/* 底框没选过颜色时先给一个看得清字的：深色的字配白，浅色的字配黑 */
function plateAuto() {
  const c = inkGet('c') || (!rowsOn() && pen.spot?.col) || '#ffffff';
  return toLab(rgbOf(c))[0] < 0.6 ? '#ffffff' : '#000000';
}
function inkForm() {
  if (!onEdit()) return;
  const all = inkWhole(),
    own = all ? {} : cur()?.ink || {},
    c = inkGet('c'),
    o = inkGet('o'),
    p = inkGet('b'),
    n = S.lines.filter(x => x.ink).length;
  $('inkD').hidden = !cur();
  $('v-ink').textContent = picks().some(i => S.lines[i].ink) ? '单独定的' : '和整首一样';
  reachForm('inkFor', inkTo());
  $('inkFor').lastElementChild.hidden = !cur()?.cho;
  $('inkOff').hidden = all || !inkLines().some(x => x.ink);
  $('inkOwn').hidden = !n;
  $('inkOwn').firstElementChild.textContent = `有 ${n} 句单独定了颜色或字体`;
  $('inkNo').hidden = !(all ? c : own.c);
  $('rimNo').hidden = !o;
  $('inkC').value = c || '#ffd84d';
  $('rimC').value = o || '#1a1016';
  $('rimW').value = inkGet('w');
  $('padNo').hidden = !p;
  $('padC').value = p || plateAuto();
  $('padO').value = inkGet('d') ?? PLATE_D;
  $('inkS').value = inkGet('s');
  $('inkSv').textContent = Math.round(inkGet('s') * 100) + '%';
  const f = all ? S.font : own.f,
    z = own.z ?? (S.own ? null : inkGet('z'));
  $('fonts').firstElementChild.lastChild.textContent = all ? '跟着背景走' : '和整首一样';
  for (const b of $('fonts').children) press(b, !(all && S.own) && b.dataset.v === String(f ?? ''));
  for (const b of $('zhs').children) press(b, +b.dataset.v === z);
}
bus.on('step edited select picks form', inkForm);
openRight('line');
