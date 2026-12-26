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
