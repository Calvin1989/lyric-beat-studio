/* 只有一段，或者有一段长得离谱（自带时间的歌词常常这样），就需要重新分段 */
const tooLong = L => {
  const c = {};
  for (const x of L) c[x.sec] = (c[x.sec] || 0) + 1;
  const n = Object.values(c);
  return n.length < 2 || Math.max(...n) > 14;
};
/* 没有空行分段时自动分段：找重复出现的连续几句，再结合较长的停顿 */
function splitSections(L) {
  const K = L.map(x => keyOf(x.text)),
    n = K.length,
    cut = new Set([0]);
  /* 歌词里原来就分好的地方也算 */
  for (let i = 1; i < n; i++) if (L[i].sec !== L[i - 1].sec) cut.add(i);
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (K[i] !== K[j] || (i && K[i - 1] === K[j - 1])) continue;
      let k = 0;
      while (j + k < n && i + k < j && K[i + k] === K[j + k]) k++;
      if (k >= 3) for (const c of [i, i + k, j, j + k]) cut.add(c);
    }
  L.forEach((l, i) => {
    const p = L[i - 1];
    if (i && l.t != null && p.t != null && l.t - (p.wt ? p.wt[p.wt.length - 1] : p.t + 2) > 3.2) cut.add(i);
  });
  /* 一段至少 4 句或 12 秒，免得画面换得太勤 */
  let last = 0,
    s = 0;
  const len = (a, b) => (L[b] && L[b].t != null && L[a].t != null ? L[b].t - L[a].t : 0);
  L.forEach((l, i) => {
    const ok = i - last >= 4 || (i - last >= 2 && len(last, i) >= 12),
      rest = n - i >= 3,
      soon = [...cut].some(c => c > i && c - i < 4);
    /* 歌词里标了副歌的，主歌副歌不能并成一段 */
    if (i && (!!l.cho !== !!L[i - 1].cho || (rest && ok && (cut.has(i) || (i - last >= 10 && !soon))))) {
      s++;
      last = i;
    }
    l.sec = s;
  });
}
/* 按段分开：每段的编号 id、里面的句子 L、有哪些不同的歌词 keys、平均多响 e */
function secList() {
  const A = [];
  for (const x of show) {
    let s = lastOf(A);
    if (!s || s.id !== x.sec) A.push((s = { id: x.sec, L: [], keys: new Set() }));
    s.L.push(x);
    s.keys.add(keyOf(S.lines[x.i].text));
  }
  for (const s of A) {
    let e = 0,
      n = 0;
    for (let i = (s.L[0].t * 100) | 0; i < lastOf(s.L).end * 100 && i < peaks.length; i += 5) {
      e += peaks[i];
      n++;
    }
    s.e = n ? e / n : 0;
  }
  return A;
}
/* 两段歌词有一半以上一样，就当是同一段在重复 */
const sameSec = (a, b) => {
  const c = [...a].filter(k => b.has(k)).length;
  return c >= 2 && c >= Math.min(a.size, b.size) * 0.5;
};
/* 认副歌：歌词重复出现的段落里，重复次数多、声音又大的那一组 */
function markChorus() {
  const secs = secList(),
    G = [];
  for (const s of secs) {
    let q = G.find(q => sameSec(s.keys, q.keys));
    if (!q) G.push((q = { keys: new Set(), secs: [] }));
    s.keys.forEach(k => q.keys.add(k));
    q.secs.push(s);
  }
  const top = Math.max(0.001, ...secs.map(s => s.e)),
    C = G.filter(q => q.secs.length > 1)
      .map(q => ({ q, v: Math.min(4, q.secs.length) + (3 * q.secs.reduce((a, s) => a + s.e, 0)) / q.secs.length / top }))
      .sort((a, b) => b.v - a.v)[0];
  for (const x of show) S.lines[x.i].cho = !!C && C.q.secs.some(s => s.id === x.sec);
  return !!C;
}
bus.on('settled', () => {
  if (show.length && show.every(x => S.lines[x.i].cho == null)) markChorus();
});
/* 每一段从几秒到几秒、是不是副歌，播放条和总览上画颜色用 */
let SECS = [];
/* 没人唱的地方：前奏 intro、间奏 mid、尾奏 out */
let GAPS = [];
const GAP_MIN = 4,
  OUT_MIN = 3;
bus.on('built', () => {
  GAPS = [];
  SECS = [];
  if (!show.length || !buf) return;
  let p = 0;
  show.forEach((s, i) => {
    s.cho = !!S.lines[s.i].cho;
    const q = lastOf(SECS);
    if (q && q.id === s.sec) q.b = s.end;
    else {
      if (q) q.b = s.t;
      SECS.push({ id: s.sec, a: s.t, b: s.end, cho: s.cho });
    }
    if (s.t - p >= GAP_MIN) GAPS.push({ a: p, b: s.t, kind: i ? 'mid' : 'intro', n: GAPS.length });
    p = Math.max(p, s.end);
  });
  if (dur - p >= OUT_MIN) GAPS.push({ a: p, b: dur, kind: 'out', n: GAPS.length });
});
