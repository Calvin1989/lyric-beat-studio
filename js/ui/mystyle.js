/* “模板”里的“我的模板”：把这首歌的样子存下来，下一首歌一键套用。副歌和其他段落分开记，段数不一样也能套 */
const STY = 'lyric-studio-styles',
  styles_ = () => {
    try {
      const a = JSON.parse(localStorage.getItem(STY));
      return Array.isArray(a) ? a.filter(x => x && typeof x.n === 'string') : [];
    } catch (e) {
      return [];
    }
  };
/* 存自己的风格时，译文、片尾、水印这些习惯也一起记住 */
const PICKS = [...LOOK_KEYS, 'endt', 'dim', 'blur', 'trOn', 'trS', 'trC', 'logo'];
function takeStyle(n) {
  const o = { n, set: {}, cho: [], ver: [] };
  for (const k of PICKS) o.set[k] = structuredClone(S[k]);
  o.set.logo.img = ''; /* 图片只在这个项目里 */
  for (const id of new Set(show.map(s => s.sec))) {
    const s = show.find(q => q.sec === id),
      x = S.lines[s.i],
      q = { cb: x.cb || s.fxa || x.fx || 'none', style: x.style ?? s.st };
    for (const k of ['mo', 'lk', 'ly']) if (x[k]) q[k] = x[k];
    /* 整段都换了同一套颜色、字体的才记，只改了一句的不算 */
    const K = new Set(S.lines.filter(y => y.sec === id).map(y => JSON.stringify(y.ink)));
    if (x.ink && K.size === 1) q.ink = x.ink;
    const L = x.cho ? o.cho : o.ver;
    if (!L.some(y => JSON.stringify(y) === JSON.stringify(q))) L.push(q);
  }
  return o;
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
  if (!A.length) box_.append(mk('p', 'dim', '还没有存过。'));
  A.forEach((o, i) => {
    const d = mk('div'),
      b = mk('button'),
      x = mk('button', 'quiet'),
      w = mk('i'),
      T = THEMES.find(t => t.id === (o.set || {}).theme);
    for (const c of rampOf(T)) {
      const u = mk('u');
      u.style.background = c;
      w.append(u);
    }
    b.append(w, o.n);
    b.onclick = () => {
      melt();
      wear(o);
      dressed(o.n);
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
const saveStyle = () => {
  const n = $('styN').value.trim() || `风格 ${styles_().length + 1}`;
  if (keepStyles([...styles_().filter(x => x.n !== n), takeStyle(n)])) {
    $('styN').value = '';
    styMenu();
    say(`“${n}”存好了，下一首歌在这里点一下就能用。`);
  }
};
$('styS').onclick = saveStyle;
onEnter('styN', saveStyle);
bus.on('step side', () => sideOn('tpl') && styMenu());
