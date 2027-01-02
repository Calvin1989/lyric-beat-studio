/* 看一眼别的样子：在一份抄出来的项目上换好，画一帧，再把原来的排回去。原来的项目一点不动 */
const twin = P => ({ ...P, lines: P.lines.map(x => ({ ...x })) });
/* 拿哪一句来画：前面十几句里，在这种风格自己的地方唱、又唱到了东西的那句，几种风格的小图才看得出不一样 */
const sampleOf = () => {
  const A = show.slice(0, 14),
    own = (styleNow().places || '').split(' '),
    v = s => {
      const q = world.st.find(q => q.L === s);
      if (!q) return -1;
      const n = own.indexOf(q.sc.pl);
      return (n < 0 ? 0 : 2 - n * 0.06) + Math.min(1, q.pics.filter(p => p.wi >= 0).length) + (q.form === 'top' ? -0.3 : 0);
    };
  return A.reduce((a, s) => (v(s) > v(a) ? s : a), A[1] || A[0]);
};
function peek(change, c) {
  const keep = S;
  pen.peek = true;
  setState(twin(keep));
  try {
    /* 还在听歌，时间没出来：先假装前面的四秒一句，只为画小图 */
    if (S.lines.every(x => x.t == null)) S.lines.slice(0, 14).forEach((x, i) => (x.t = Math.min(4, dur / 16) * (i + 0.5)));
    change(S);
    build();
    const s = sampleOf();
    if (s) onCanvas(c, () => frame(goodAt(s)));
  } finally {
    setState(keep);
    pen.peek = false;
    build();
  }
}
/* 一句歌词最好看的那一刻：字都出来了，镜头还没往下一句走 */
function goodAt(s) {
  const q = show[show.indexOf(s) + 1],
    n = q && world.st.find(x => x.L === q);
  return Math.max(s.t, Math.min(s.end - 0.16, lastOf(s.W).t + 1.3, n ? n.t - n.lead - 0.02 : 1e9));
}
