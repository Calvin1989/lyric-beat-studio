/* 看一眼别的样子：在一份抄出来的项目上换好，画一帧，再把原来的排回去。原来的项目一点不动 */
const twin = P => ({ ...P, lines: P.lines.map(x => ({ ...x })) });
/* 拿哪一句来画：在这种风格自己的地方唱、又唱到了东西的那句。had 是别的小图已经用了的 [{ i 第几句, pl 在哪儿 }]，
   尽量不再用同一句、同一个地方，几种风格摆在一起才看得出不一样 */
const sampleOf = had => {
  const A = show.slice(0, 40),
    own = (styleNow().places || '').split(' '),
    v = s => {
      const q = world.st.find(q => q.L === s);
      if (!q) return -1;
      const n = own.indexOf(q.sc.pl);
      return (
        (n < 0 ? 0 : 2 - n * 0.06) +
        Math.min(1, q.pics.filter(p => p.wi >= 0).length) +
        (q.form === 'top' ? -0.3 : 0) -
        had.filter(o => o.i === s.i).length * 0.9 -
        (world.kind === 'road' ? had.filter(o => o.pl === q.sc.pl).length * 1.6 : 0)
      );
    };
  return A.reduce((a, s) => (v(s) > v(a) ? s : a), A[1] || A[0]);
};
/* 返回画的是哪一句、在哪儿 */
function peek(change, c, had = []) {
  return staged(change, () => {
    const s = sampleOf(had);
    if (!s) return null;
    onCanvas(c, () => frame(goodAt(s)));
    return { i: s.i, pl: world.st.find(q => q.L === s)?.sc.pl };
  });
}
/* 在抄出来的项目上换好样子、排好，交给 fn 用，再换回来 */
function staged(change, fn) {
  const keep = S;
  pen.peek = true;
  setState(twin(keep));
  try {
    /* 还在听歌，时间没出来：先假装前面的四秒一句，只为画小图 */
    if (S.lines.every(x => x.t == null)) S.lines.slice(0, 14).forEach((x, i) => (x.t = Math.min(4, dur / 16) * (i + 0.5)));
    change(S);
    build();
    return fn();
  } finally {
    setState(keep);
    pen.peek = false;
    build();
  }
}
/* 换了样子的第 i 句那一小段，能放。先排好留着，之后一帧一帧画的时候只换上去，不用重排；返回 { from, still, draw } */
function reelOf(change, i) {
  return staged(change, () => {
    const s = show.find(q => q.i === i);
    if (!s) return null;
    const mine = [S, show, world, GAPS, SECS],
      swap = ([a, b, c, d, e]) => {
        setState(a);
        setShow(b);
        world = c;
        GAPS = d;
        SECS = e;
      };
    return {
      from: Math.max(0, s.t - 0.5),
      still: goodAt(s),
      /* 在 c 上画第 t 秒。ready 是先拿几毫秒备料，返回备齐了没有 */
      draw(c, t, ready) {
        const was = [S, show, world, GAPS, SECS];
        swap(mine);
        pen.peek = true;
        lacks.length = 0;
        try {
          onCanvas(c, () => {
            ready = !ready || !warmUp(10, camAt(t).i, 4);
            frame(t);
          });
        } finally {
          pen.peek = false;
          swap(was);
        }
        return ready;
      }
    };
  });
}
/* 一句歌词最好看的那一刻：字都出来了，镜头还没往下一句走 */
function goodAt(s) {
  const q = show[show.indexOf(s) + 1],
    n = q && world.st.find(x => x.L === q);
  return Math.max(s.t, Math.min(s.end - 0.16, lastOf(s.W).t + 1.3, n ? n.t - n.lead - 0.02 : 1e9));
}
