/* “整个视频”里的配色和字体：整套配色、英文字体、中文字体。对整首歌生效 */
/* 配色的五个代表色。没有自己颜色的那一套，用这五个 */
const rampOf = T => (T && T.ramp) || ['#1d2a6d', '#e2452f', '#ff6b35', '#ffcf3f', '#f6e7cf'];
$('themes').innerHTML = THEMES.map(
  T =>
    `<button class="tile" data-v="${T.id}"><i class="sw">${rampOf(T)
      .map(c => `<u style="background:${c}"></u>`)
      .join('')}</i><span>${T.n}</span></button>`
).join('');
const relook = () => {
  melt();
  cache.clear();
  vcache.clear();
  reform();
  paint();
  commit();
  bus.emit('look');
};
for (const b of $('themes').children)
  b.onclick = () => {
    const T = THEMES.find(q => q.id === b.dataset.v);
    S.theme = T.id;
    S.font = T.font;
    relook();
    showOff();
  };
[['', '跟着背景走'], ...FONT_ZH.map((n, i) => [i, n])].forEach(([v, n]) => {
  const b = mk('button', 'tile ft'),
    e = mk('em', '', v === '' ? 'Auto' : 'Lyrics');
  if (v !== '') {
    e.style.fontFamily = F[v].f;
    e.style.fontWeight = F[v].w;
    if (F[v].s) e.style.fontStyle = 'italic';
  }
  b.dataset.v = v;
  b.append(e, mk('span', '', n));
  b.onclick = () => {
    S.font = v === '' ? null : v;
    S.own = null;
    relook();
    showOff();
  };
  $('fonts').append(b);
});
ZH.forEach((z, i) => {
  const b = mk('button', 'tile ft'),
    e = mk('em', '', '歌词');
  e.style.fontFamily = z.f;
  e.style.fontWeight = z.w;
  b.dataset.v = i;
  b.append(e, mk('span', '', z.n));
  b.onclick = async () => {
    S.zh = i;
    S.own = null;
    commit();
    await loadFonts();
    relook();
  };
  $('zhs').append(b);
});

function colorForm() {
  if (!onEdit()) return;
  for (const b of $('themes').children) press(b, b.dataset.v === (S.theme || ''));
  for (const b of $('fonts').children) press(b, !S.own && b.dataset.v === String(S.font ?? ''));
  for (const b of $('zhs').children) press(b, !S.own && +b.dataset.v === (S.zh || 0));
}
bus.on('step edited form', colorForm);
