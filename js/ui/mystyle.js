/* 我的风格：把这首歌的样子存下来，下一首歌一键套用。副歌和其他段落分开记，段数不一样也能套 */
const STY = 'lyric-studio-styles',
  styles_ = () => {
    try {
      const a = JSON.parse(localStorage.getItem(STY));
      return Array.isArray(a) ? a.filter(x => x && typeof x.n === 'string') : [];
    } catch (e) {
      return [];
    }
  };
const PICKS = [
  'theme',
  'font',
  'zh',
  'boost',
  'blend',
  'cut',
  'burst',
  'voice',
  'icons',
  'moves',
  'gap',
  'endt',
  'dim',
  'card',
  'trOn',
  'trS',
  'mode',
  'ink',
  'spec',
  'bar',
  'deco',
  'logo'
];
function takeStyle(n) {
  const o = { n, set: {}, cho: [], ver: [] };
  for (const k of PICKS) o.set[k] = structuredClone(S[k]);
  o.set.logo.img = ''; /* 图片只在这个项目里 */
  for (const id of new Set(show.map(s => s.sec))) {
    const s = show.find(q => q.sec === id),
      x = S.lines[s.i],
      q = { cb: x.cb || s.fxa || x.fx || 'none', style: x.style ?? s.st };
    for (const k of ['mo', 'lk', 'ly']) if (x[k]) q[k] = x[k];
    const L = x.cho ? o.cho : o.ver;
    if (!L.some(y => JSON.stringify(y) === JSON.stringify(q))) L.push(q);
  }
  return o;
}
/* 歌词重复的段落套同一个样子 */
function useStyle(o) {
  const img = S.logo.img;
  for (const k of PICKS) if (o.set && o.set[k] !== undefined) S[k] = structuredClone(o.set[k]);
  S.logo.img = img;
  if (!THEMES.some(t => t.id === S.theme)) S.theme = '';
  if (S.font != null && !F[S.font]) S.font = null;
  if (!ZH[S.zh]) S.zh = 0;
  S.own = null;
  const seen = [],
    n = { cho: 0, ver: 0 };
  for (const id of new Set(S.lines.map(x => x.sec))) {
    const L = S.lines.filter(x => x.sec === id),
      K = L.map(x => keyOf(x.text)).filter(Boolean),
      kind = (L[0].cho && o.cho.length) || !o.ver.length ? 'cho' : 'ver',
      A = o[kind];
    if (!A.length) continue;
    let q = seen.find(
      y => y.kind === kind && K.filter(k => y.K.includes(k)).length >= Math.max(2, Math.min(K.length, y.K.length) * 0.5)
    );
    if (!q) seen.push((q = { K, kind, a: A[n[kind]++ % A.length] }));
    for (const x of L) {
      for (const k of ['cb', 'mo', 'lk', 'ly', 'style']) delete x[k];
      if (comboOf(q.a.cb)) x.cb = q.a.cb;
      if (SCENES[q.a.style]) x.style = q.a.style;
      for (const [k, T] of [
        ['mo', MOTIONS],
        ['lk', LOOKS],
        ['ly', LAYOUTS]
      ])
        if (Object.hasOwn(T, q.a[k] || '')) x[k] = q.a[k];
    }
  }
  bus.emit('words');
  after();
  relook();
  showOff();
}
const keepStyles = a => {
  try {
    localStorage.setItem(STY, JSON.stringify(a.slice(-24)));
    return true;
  } catch (e) {
    say('浏览器不让保存，没有存下来。');
    return false;
  }
};
function styMenu() {
  const box_ = $('styL'),
    A = styles_();
  box_.textContent = '';
  if (!A.length) box_.append(mk('p', 'dim', '还没有存过。调好一首歌的样子后存下来，下一首直接用。'));
  A.forEach((o, i) => {
    const d = mk('div'),
      b = mk('button'),
      x = mk('button', 'quiet'),
      w = mk('i'),
      T = THEMES.find(t => t.id === (o.set || {}).theme);
    for (const c of (T && T.ramp) || ['#1d2a6d', '#e2452f', '#ff6b35', '#ffcf3f', '#f6e7cf']) {
      const u = mk('u');
      u.style.background = c;
      w.append(u);
    }
    b.append(w, o.n);
    b.onclick = () => {
      $('mSty').hidePopover();
      useStyle(o);
      say(`已经换成“${o.n}”，不满意可以撤销。`);
    };
    setIcon(x, 'del', `删除“${o.n}”`);
    x.onclick = () => {
      keepStyles(A.filter((_, j) => j !== i));
      styMenu();
    };
    d.append(b, x);
    box_.append(d);
  });
}
$('mSty').addEventListener('toggle', e => {
  if (e.newState === 'open') {
    styMenu();
    $('styN').value = '';
  }
});
const saveStyle = () => {
  const n = $('styN').value.trim() || `风格 ${styles_().length + 1}`;
  if (keepStyles([...styles_().filter(x => x.n !== n), takeStyle(n)])) {
    $('mSty').hidePopover();
    say(`“${n}”存好了，下一首歌在这里点一下就能用。`);
  }
};
$('styS').onclick = saveStyle;
$('styN').onkeydown = e => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    saveStyle();
  }
};
