/* 现在改的是谁，只在这一处说了算：all 整首歌，sec 这一段，line 这一句。
   “动画”和“背景”上面一直摆着这三个选项，选了就记住；素材按段来；别的几栏总是整首。
   选了一段或一句就锁住，歌放到别处也不会改错地方 */
let scope = 'all',
  want_ = 'all';
const setScope = v => {
    want_ = v;
    aimNow();
  },
  aimNow = () => (scope = side === 'photo' ? 'sec' : ['fx', 'bg'].includes(side) ? want_ : 'all');
bus.on('step side', aimNow);
const aimed = () => scope !== 'all' && !!S.lines[sel];
const hereI = () => {
  if (aimed()) return sel;
  const x = playing || sel < 0 ? lineAt(now()) || show[0] : show.find(s => s.i === sel);
  return x ? x.i : 0;
};
const target = () => {
  const c = S.lines[hereI()];
  return !c
    ? []
    : scope === 'all'
      ? S.lines
      : scope === 'sec'
        ? S.lines.filter(x => x.sec === c.sec)
        : many()
          ? picks().map(i => S.lines[i])
          : [c];
};
/* 选中的这些句子，某一项是不是都一样。不一样返回 undefined */
const same_ = k => {
  const L = target(),
    v = L[0] && (L[0][k] ?? null);
  return L.every(x => (x[k] ?? null) === v) ? v : undefined;
};
/* “本句”这个选项，选中了好几句时就是它们 */
const lineWord = () => (many() ? `${picks().length} 句` : '本句');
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
/* 让面板照现在的样子重新填一遍 */
const reform = () => bus.emit('form');
for (const b of $('scope').children)
  b.onclick = () => {
    setScope(b.dataset.v);
    bus.emit('form');
    paint();
  };
function aimForm() {
  if (!sideOn('fx', 'bg') || !show.length) return;
  for (const b of $('scope').children) press(b, b.dataset.v === scope);
  $('scope').firstElementChild.textContent = lineWord();
  const n = target().length,
    x = S.lines[hereI()];
  const some = scope === 'line' && many();
  $('scNote').hidden = scope !== 'all' && !some;
  $('scNote').textContent = some ? `会改到选中的 ${n} 句` : `会改到整首 ${n} 句`;
  /* 这时候看不到歌词列表，改哪一句、哪一段就在这里挑 */
  const p = $('scPick');
  p.hidden = scope === 'all' || some;
  if (!p.hidden) {
    const O =
        scope === 'line'
          ? S.lines.map((q, i) => [i, `第 ${i + 1} 句：${q.text}`])
          : [...new Set(S.lines.map(q => q.sec))].map((id, k) => {
              const L = S.lines.filter(q => q.sec === id);
              return [S.lines.indexOf(L[0]), `第 ${k + 1} 段${L[0].cho ? '（副歌）' : ''}，${L.length} 句：${L[0].text}`];
            }),
      key = JSON.stringify(O);
    if (p.dataset.k !== key) {
      p.dataset.k = key;
      p.replaceChildren(...O.map(([v, t]) => new Option(t, v)));
    }
    p.value = scope === 'line' ? S.lines.indexOf(x) : S.lines.findIndex(q => q.sec === x.sec);
  }
}
$('scPick').onchange = e => {
  select(+e.target.value);
  bus.emit('form');
};
bus.on('step side edited select picks form', aimForm);
bus.on('line', () => playing && aimForm());
/* 第 n 段，从 1 数起 */
const secNo = x => [...new Set(S.lines.map(q => q.sec))].indexOf(x.sec) + 1;
