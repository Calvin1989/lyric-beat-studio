/* “设计画面”里“现在改的是谁”，只在这一处说了算：整首歌、这一段、这一句。
   选了一段或一句就锁住，放歌放到别处也不会改错地方；要换目标，点小卡片、用上下键，或者再点一次“这一段” */
let scope = 'all',
  aimOn = true; /* 面板上有没有“改哪里”这一条。没有的时候，就跟着现在放到的那句走 */
const setScope = v => (scope = v),
  setAimOn = v => (aimOn = v);
const aimed = () => aimOn && scope !== 'all' && !!S.lines[sel];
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
