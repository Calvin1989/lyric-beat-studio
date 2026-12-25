/* “整个视频”里的整套配色 */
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

function colorForm() {
  if (!onEdit()) return;
  for (const b of $('themes').children) press(b, b.dataset.v === (S.theme || ''));
}
bus.on('step edited form', colorForm);
