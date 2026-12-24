/* 现在改的是谁，只在这一处说了算：all 整首歌，sec 这一段，line 这一句。
   “文字”和“背景”上面一直摆着这三个选项，写着会影响几句，选了就记住；素材按段来；模板和“更多”总是整首。
   选了一段或一句就锁住，歌放到别处也不会改错地方 */
let scope = 'all',
  want_ = 'all';
const setScope = v => {
    want_ = v;
    aimNow();
  },
  aimNow = () => (scope = page === 'photo' ? 'sec' : page === 'look' && ['fx', 'bg'].includes(subNow()) ? want_ : 'all');
bus.on('step tab', aimNow);
const aimed = () => scope !== 'all' && !!S.lines[sel];
const hereI = () => {
  if (aimed()) return sel;
  const x = playing || sel < 0 ? lineAt(now()) || show[0] : show.find(s => s.i === sel);
  return x ? x.i : 0;
};
const target = () => {
  const c = S.lines[hereI()];
  return !c ? [] : scope === 'all' ? S.lines : scope === 'sec' ? S.lines.filter(x => x.sec === c.sec) : [c];
};
/* 选中的这些句子，某一项是不是都一样。不一样返回 undefined */
const same_ = k => {
  const L = target(),
    v = L[0] && (L[0][k] ?? null);
  return L.every(x => (x[k] ?? null) === v) ? v : undefined;
};
/* 换完花样，把改的地方放给你看 */
const showOff = () => {
  if (busy) return;
  const s = show.find(q => q.i === hereI());
  if (!s) return;
  if (!playing) start(Math.max(0, s.t - 0.25), Math.min(dur, s.end), s.t + 0.001);
  else if (aimed() && !target().includes(S.lines[(lineAt(now()) || s).i])) start(Math.max(0, s.t - 0.25));
};
const applyTo = fn => {
  melt();
  for (const x of target()) fn(x);
  after();
  showOff();
};
/* 让右边的面板照现在的样子重新填一遍 */
const reform = () => bus.emit('form');
for (const b of $('scope').children)
  b.onclick = () => {
    setScope(b.dataset.v);
    bus.emit('form');
    paint();
  };
function aimForm() {
  if (page !== 'look' || !show.length) return;
  for (const b of $('scope').children) press(b, b.dataset.v === scope);
  const n = target().length,
    x = S.lines[hereI()];
  $('scNote').textContent =
    scope === 'all'
      ? `会改到整首 ${n} 句`
      : scope === 'sec'
        ? `会改到第 ${[...new Set(S.lines.map(q => q.sec))].indexOf(x.sec) + 1} 段${x.cho ? '（副歌）' : ''}的 ${n} 句`
        : `只改第 ${S.lines.indexOf(x) + 1} 句：${x.text}`;
}
bus.on('step tab edited select form', aimForm);
bus.on('line', () => playing && aimForm());
