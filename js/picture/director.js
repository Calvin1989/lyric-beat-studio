/* 导演：决定每一段用什么画面、每一句配什么小动画、每个词怎么动。
   规则：歌词重复的段落（比如副歌）始终用同一种画面；其余段落按歌词内容和音乐强弱挑选 */
let plan = { groups: [], secs: [] };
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
/* 把重复的段落归到一组 */
function groupSecs(secs) {
  const G = [];
  for (const s of secs) {
    let q = G.find(q => sameSec(s.keys, q.keys));
    if (!q) G.push((q = { keys: new Set(), secs: [] }));
    s.keys.forEach(k => q.keys.add(k));
    q.secs.push(s);
    s.g = q;
  }
  return G;
}
/* 画面和小动画选定后就记在每一句上（pick、ai），之后改时间、改字都不会牵动别的句子 */
function direct() {
  const secs = secList();
  if (show.some(x => S.lines[x.i].pick == null)) {
    for (const s of secs) {
      s.txt = s.L.map(x => S.lines[x.i].text).join(' ');
      s.zh = s.L.map(x => S.lines[x.i].tr || '').join(' ') + (cjn(s.txt) ? s.txt : '');
      s.had = s.L.map(x => S.lines[x.i].pick).find(p => p != null);
    }
    const es = secs.map(s => s.e),
      lo = Math.min(...es),
      hiE = Math.max(...es),
      G = groupSecs(secs),
      seed = S.seed || 0;
    for (const s of secs) s.n = hiE - lo > 0.02 ? ((s.e - lo) / (hiE - lo)) * 2 - 1 : 0;
    const used = {},
      words = s => (s.txt.match(/[\w'’]+/g) || []).map(bare),
      had = q => q.secs.map(s => s.had).find(p => p != null);
    G.map((q, i) => ({ q, i }))
      .sort((a, b) => (had(b.q) != null) - (had(a.q) != null) || b.q.secs.length - a.q.secs.length || a.i - b.i)
      .forEach(({ q, i }) => {
        if (had(q) != null) {
          q.st = had(q);
          used[q.st] = (used[q.st] || 0) + 1;
          return;
        }
        const ws = q.secs.flatMap(words),
          zh = q.secs.map(s => s.zh).join(' '),
          en = q.secs.reduce((a, s) => a + s.n, 0) / q.secs.length,
          sol = SOLEMN.test(q.secs.map(s => s.txt).join(' ')) || SOLEMN_ZH.test(zh),
          rep = q.secs.length > 1 ? 0.4 : 0;
        let best = -1e9;
        const han = q.secs.some(s => cjn(s.txt) > s.txt.length * 0.4);
        SCENES.forEach((c, k) => {
          if (c.key || c.own || (c.zh_ && !han)) return;
          const hit = ws.filter(w => c.en.test(w)).length / q.secs.length + ((zh.match(c.zh) || []).length * 0.5) / q.secs.length,
            near_ = secs.some((s, j) => s.g === q && [secs[j - 1], secs[j + 1]].some(o => o && o.g !== q && (o.had ?? o.g.st) === k));
          const v =
            Math.log2(1 + hit) * 1.1 +
            c.mood * (sol ? -1.2 : en * 0.8 + rep) +
            (c.zh_ ? 0.7 : 0) -
            (used[k] || 0) * 1.1 -
            (!used[k] && Object.keys(used).length >= 5 ? 1.8 : 0) -
            (near_ ? 3 : 0) +
            rnd(k * 7 + i * 3 + S.ttl.length + seed * 31) * (seed ? 1.6 : 0.25);
          if (v > best) {
            best = v;
            q.st = k;
          }
        });
        used[q.st] = (used[q.st] || 0) + 1;
      });
    for (const s of secs) s.st = s.had ?? s.g.st;
  }
  for (const s of secs) {
    lastOf(s.L).fin = true;
    for (const x of s.L) x.pair = SCENES[S.lines[x.i].style ?? S.lines[x.i].pick ?? s.st]?.pair;
  }
  secs.forEach((s, j) => {
    const a = s.L[0].t,
      z = secs[j + 1] ? secs[j + 1].L[0].t : Math.min(dur, s.L[s.L.length - 1].end + 2);
    for (const x of s.L) {
      x.s0 = a;
      x.s1 = z;
      x.cho = !!S.lines[x.i].cho;
      const em = S.lines[x.i].em || {};
      x.W.forEach((w, k) => (w.em = em[k] || null));
    }
  });
  mixFx(secs, loud);
  let last = [],
    put_ = '';
  for (const s of secs)
    for (const x of s.L) {
      const Ln = S.lines[x.i],
        sol = SOLEMN.test(Ln.text) || SOLEMN_ZH.test(Ln.tr || '');
      x.auto = Ln.pick ?? s.st;
      x.st = Ln.style != null ? Ln.style : S.style === 'auto' ? x.auto : +S.style;
      const F = S.moves === false ? [] : movesIn(Ln.text, x.W);
      x.W.forEach((w, i) => (w.fx = (!sol || F[i] === 'fade') && F[i]));
      const H = picsIn(Ln.text, Ln.tr, x.W);
      x.ai = Ln.ai ?? (sol ? '' : bestPic(H, last));
      last = [x.ai, ...last].slice(0, 3);
      x.m = null;
      const id = Ln.icon || x.ai;
      if (!SKIES[Ln.put] && (id === 'none' || !id || (S.icons === false && !Ln.icon))) continue;
      /* 自己挑的图案，歌词里没有对应的词，就对着第一个字 */
      const h = H.find(q => WORDS[q.k][0] === id),
        wi = h ? h.wi : 0,
        A = ((h && WORDS[h.k][1]) || PUT_AUTO).split(' '),
        n = Math.floor(rnd(x.i * 7 + S.fseed) * A.length),
        put = Ln.put || (A[n] === put_ ? A[(n + 1) % A.length] : A[n]);
      put_ = put;
      x.m = { id, put, wi, t: x.W[wi].t };
    }
  plan = { secs };
}
/* 挑一个最合适的。前两句刚用过的不再用；太常见的词，上一句已经有图案了就不出 */
function bestPic(H, last) {
  const q = H.find(q => !last.slice(0, 2).includes(WORDS[q.k][0]) && (q.v > 1.5 || !last[0]));
  return q ? WORDS[q.k][0] : '';
}
/* 认副歌：歌词重复出现的段落里，重复次数多、声音又大的那一组 */
function markChorus() {
  const secs = secList(),
    G = groupSecs(secs);
  const top = Math.max(0.001, ...secs.map(s => s.e)),
    C = G.filter(q => q.secs.length > 1)
      .map(q => ({ q, v: Math.min(4, q.secs.length) + (3 * q.secs.reduce((a, s) => a + s.e, 0)) / q.secs.length / top }))
      .sort((a, b) => b.v - a.v)[0];
  for (const x of show) S.lines[x.i].cho = !!C && C.q.secs.some(s => s.id === x.sec);
  return !!C;
}
/* 把现在的选择记下来 */
function keepPicks() {
  for (const x of show) {
    const L = S.lines[x.i];
    if (L.pick == null) L.pick = x.auto;
    if (L.ai == null) L.ai = x.ai;
    if (!L.fx) L.fx = x.fxa;
  }
  if (show.length && show.every(x => S.lines[x.i].cho == null)) markChorus();
}
bus.on('built', direct);
bus.on('settled', keepPicks);
