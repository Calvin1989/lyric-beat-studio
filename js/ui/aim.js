/* 现在改的是谁，只在这一处说了算：all 整首歌，sec 这一段，line 这一句。
   换样子默认改整首；从歌词里点一句进来，就只改那一句，改完可以用到整段、整首。放照片按段来。
   选了一段或一句就锁住，歌放到别处也不会改错地方 */
let scope = 'all',
  next_ = 'all';
const setScope = v => (scope = v),
  aimNext = v => (next_ = v); /* 下一次打开“换样子”时改谁 */
bus.on('step', p => {
  scope = p === 'photo' ? 'sec' : p === 'look' ? next_ : 'all';
  next_ = 'all';
});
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
