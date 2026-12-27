/* 只导出一段时，选哪一段 */
/* 自动挑高潮：优先副歌里声音最大的一次，从一句的开头起，在一句的结尾收 */
function pickClip(len) {
  if (!show.length) return null;
  const secs = [...new Set(show.map(x => x.sec))].map(id => show.filter(x => x.sec === id)),
    e = s => {
      let v = 0,
        n = 0;
      for (let i = (s[0].t * 100) | 0; i < Math.min(peaks.length, (s[0].t + len) * 100); i += 5) {
        v += peaks[i];
        n++;
      }
      return n ? v / n : 0;
    },
    C = secs.filter(s => s[0].cho),
    L = (C.length ? C : secs).filter(s => s[0].t + len * 0.6 < dur),
    b = (L.length ? L : secs).sort((p, q) => e(q) - e(p))[0],
    a = Math.max(0, b[0].t - 0.45);
  const z = show
    .filter(x => x.t >= b[0].t && x.W[x.W.length - 1].t + 0.7 <= a + len)
    .map(x => Math.min(x.end, a + len))
    .pop();
  return { a, b: Math.min(dur, z && z - a >= Math.min(12, len * 0.7) ? z : a + len) };
}
/* 从第 i 句唱到第 j 句（show 里的第几个）。前后多留一点点，但不带进旁边的句子 */
function clipOf(i, j) {
  const p = show[i - 1],
    x = show[i],
    y = show[j],
    n = show[j + 1];
  return {
    a: Math.max(0, p ? Math.min(p.end, x.t) : 0, x.t - 0.3),
    b: Math.min(dur, n ? Math.max(y.end, Math.min(n.t - 0.02, y.end + 0.3)) : y.end + 0.6)
  };
}
/* 反过来：这一段大致是从第几句到第几句 */
function clipLines(c) {
  let i = show.findIndex(s => (s.t + s.end) / 2 > c.a);
  if (i < 0) i = show.length - 1;
  let j = i;
  while (show[j + 1] && (show[j + 1].t + show[j + 1].end) / 2 < c.b) j++;
  return [i, j];
}

/* 同一段只推荐一次。保留首、末两次副歌，另给播放头所在句。 */
function clipStarts(t, len) {
  const out = [], seen = new Set();
  const add = (i, title) => {
    const s = show[i];
    if (!s || seen.has(s.t) || s.t >= dur - 0.1 || s.end <= 0) return;
    seen.add(s.t);
    out.push({ i, title });
  };
  const C = show.filter((s, i) => s.cho && (!i || !show[i-1].cho || show[i-1].sec !== s.sec));
  if (C.length) {
    add(show.indexOf(C[0]), C.length > 1 ? '第一次副歌' : '副歌');
    if (C.length > 1) add(show.indexOf(lastOf(C)), '最后一次副歌');
  } else if (show.length) {
    const best = pickClip(len);
    add(show.findIndex(s => s.t >= best.a), '推荐段落');
  }
  add(Math.max(0, show.indexOf(lineAt(t))), '当前句');
  return out;
}
function lastInClip(i, len) {
  let j = i;
  const end = show[i].t + len;
  while (j + 1 < show.length && show[j+1].t < dur && show[j+1].end <= end + 0.05) j++;
  return j;
}
