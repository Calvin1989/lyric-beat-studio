/* 现在改的是谁，只在这一处说了算：line 这一句（选中了好几句就是它们），sec 这一段，all 整首歌，cho 全部副歌。
   “本句、本段”三处共用一份：动画和背景（look）、在画面上拖歌词（pos）、单独的颜色和字体（ink），在哪里选都一样。
   “整首”和“全部副歌”只在选的那一处算数，记在 wide 里：给整首换了动画，再去画面上拖，拖的还是本句或本段。
   素材按段来；别的几栏总是整首。选了一段或一句就锁住，歌放到别处也不会改错地方 */
let scope = 'all',
  reach_ = 'line';
const wide = new Map([['look', 'all']]),
  reachOf = at => wide.get(at) || reach_,
  aimNow = () => (scope = side === 'photo' ? 'sec' : ['fx', 'bg'].includes(side) ? reachOf('look') : 'all');
function setReach(at, v) {
  if (v === 'line' || v === 'sec') {
    reach_ = v;
    wide.clear();
  } else wide.set(at, v);
  aimNow();
  reform();
  paint();
}
bus.on('step side', aimNow);
/* I 是哪几句，返回按 v 要改到的句子 */
const linesOf = (v, I = picks()) => {
  const L = I.map(i => S.lines[i]).filter(Boolean),
    secs = new Set(L.map(x => x.sec));
  return v === 'all' ? S.lines : v === 'line' ? L : S.lines.filter(x => (v === 'cho' ? x.cho : secs.has(x.sec)));
};
const aimed = () => scope !== 'all' && !!S.lines[sel];
const hereI = () => {
  if (aimed()) return sel;
  const x = playing || sel < 0 ? lineAt(now()) || show[0] : show.find(s => s.i === sel);
  return x ? x.i : 0;
};
const target = () => linesOf(scope, aimed() && side !== 'photo' ? picks() : [hereI()]);
/* 三处的选项长得一样：前两格写清楚会改几句，亮着的是现在选的 v */
function reachForm(id, v) {
  const [a, b] = $(id).children;
  a.textContent = lineWord();
  b.textContent = `本段 ${linesOf('sec').length} 句`;
  for (const q of $(id).children) press(q, q.dataset.v === v);
}
for (const [id, at] of [
  ['scope', 'look'],
  ['tFor', 'pos'],
  ['inkFor', 'ink']
])
  for (const b of $(id).children) b.onclick = () => setReach(at, b.dataset.v);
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
function aimForm() {
  if (!sideOn('fx', 'bg') || !show.length) return;
  reachForm('scope', scope);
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
