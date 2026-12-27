/* 对完时间以后，拿听到的字和贴的歌词比一遍：哪里在唱、歌词里却没有；没对上的句子，唱的到底是什么。
   歌早就听过了，这里只是再比一次，不用等 */
/* 读音一样的字算同一个：唱歌听不出是哪个同音字。英文按字母比 */
let soundOf = null;
function soundKey(s) {
  if (!soundOf && window.ENGINE?.zh) {
    soundOf = new Map();
    ENGINE.zh.same.split(' ').forEach((g, i) => {
      for (const c of g) if (!soundOf.has(c)) soundOf.set(c, i);
    });
  }
  return [...keyOf(s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))].map(c => soundOf?.get(c) ?? c);
}
/* 在 b 里找最像 a 的一截，返回 { s 有多像, i, j 从第几个到第几个之前 } */
function findIn(a, b) {
  const n = b.length;
  let D = Array.from({ length: n + 1 }, (_, j) => [0, j]);
  a.forEach((x, i) => {
    const N = [[i + 1, 0]];
    for (let j = 1; j <= n; j++) {
      const p = D[j - 1][0] + (x === b[j - 1] ? 0 : 1),
        q = D[j][0] + 1,
        r = N[j - 1][0] + 1;
      N[j] = p <= q && p <= r ? [p, D[j - 1][1]] : q <= r ? [q, D[j][1]] : [r, N[j - 1][1]];
    }
    D = N;
  });
  const j = D.reduce((k, d, i) => (d[0] < D[k][0] ? i : k), 0);
  return { s: a.length ? 1 - D[j][0] / a.length : 0, i: D[j][1], j };
}
/* 哪些听到的字、哪几句歌词，已经互相对上了 */
function matched(W, L) {
  const hit = new Set(),
    ok = new Set();
  for (const x of L) {
    const H = W.filter(w => w.t >= x.t - 0.6 && w.t <= lastOf(x.wt || [x.t]) + 0.7),
      at = [],
      { s, i, j } = findIn(
        soundKey(x.text),
        H.flatMap(w => soundKey(w.w).map(c => (at.push(w), c)))
      );
    if (s < 0.5) continue;
    ok.add(x);
    for (const w of at.slice(i, j)) hit.add(w);
  }
  return { hit, ok };
}
/* 没对上的字里，听到的比歌词多出一大截的地方。听到一个字加一，歌词里有一个就减一，找加起来最多的那一截；取走，两边再找。
   对上的句子把前后隔开。只多几个字的多半是和声、听错，不提 */
const TOO_MANY = 5;
function extraSpans(W, L, { hit, ok }) {
  const E = [
      ...W.filter(w => !hit.has(w)).map(w => ({ t: w.t, v: 1 })),
      ...L.flatMap(x => (ok.has(x) ? [{ t: x.t, v: -1e9 }] : (x.wt || [x.t]).map(t => ({ t, v: -1.1 }))))
    ].sort((a, b) => a.t - b.t),
    R = [],
    look = (a, b) => {
      let top = 0,
        i = 0,
        j = -1;
      for (let k = a, s = 0, from = a; k < b; k++) {
        if (s <= 0) {
          s = 0;
          from = k;
        }
        s += E[k].v;
        if (s > top) [top, i, j] = [s, from, k];
      }
      if (top < TOO_MANY) return;
      R.push([E[i].t, E[j].t]);
      look(a, i);
      look(j + 1, b);
    };
  look(0, E.length);
  return R.sort((a, b) => a[0] - b[0]);
}
/* 把一截听到的字写成一句句。贴过的歌词里有差不多的，多半是副歌又唱了一遍，就用贴的那句，译文也带上。
   old 是贴过的第几句，听写的没有；ok 为真就是几乎一样，不用再核对。
   有点像、又听得很清楚的，多半是副歌换了几个字，还是照听到的写 */
function writeOut(H, L) {
  /* 零星一两个字不成句 */
  if (H.length < (H.some(w => w.en) ? 2 : 3)) return [];
  const at = [],
    B = H.flatMap((w, k) => soundKey(w.w).map(c => (at.push(k), c))),
    clear = (i, j) => H.slice(i, j).reduce((s, w) => s + w.p, 0) / (j - i);
  let best = null;
  L.forEach((x, old) => {
    const a = soundKey(x.text),
      f = a.length >= (cjn(x.text) ? 4 : 9) && findIn(a, B);
    if (!f || f.s < 0.6 || f.j <= f.i) return;
    const i = at[f.i],
      j = at[f.j - 1] + 1;
    if (f.s < 0.8 && clear(i, j) > 0.75) return;
    if (!best || f.s * a.length > best.v) best = { v: f.s * a.length, i, j, x, old, ok: f.s >= 0.8 };
  });
  if (!best)
    return cutLines(H)
      .filter(W => W.length > 1)
      .map(W => {
        const { text, t, wt } = draftLine(W);
        return { text, t, wt, p: W.reduce((s, w) => s + w.p, 0) / W.length };
      });
  const { i, j, x, old, ok } = best;
  return [...writeOut(H.slice(0, i), L), { text: x.text, tr: x.tr || '', t: H[i].t, old, ok }, ...writeOut(H.slice(j), L)];
}
/* 副歌再唱一遍，前后几句的顺序多半也一样：挨着的那句认出来了，这一句没听清、又有点像，就算是 */
function byOrder(R, L) {
  const use = (i, k) => {
    const x = R[i];
    if (L[k] && x.old == null && x.p < 0.75 && findIn(soundKey(L[k].text), soundKey(x.text)).s >= 0.4)
      R[i] = { text: L[k].text, tr: L[k].tr || '', t: x.t, old: k };
  };
  for (let i = 1; i < R.length; i++) if (R[i - 1].old != null) use(i, R[i - 1].old + 1);
  for (let i = R.length - 2; i >= 0; i--) if (R[i + 1].old != null) use(i, R[i + 1].old - 1);
  return R;
}
/* 没有歌词、却在唱的地方。W 是听到的字，L 是歌词，时间都按歌词的算。
   每处：a、b 从几秒到几秒，n 听到几个字，L 该补的句子，p 有多大把握 */
function missedIn(W, L) {
  const has = L.filter(x => x.t != null);
  if (!has.length) return [];
  const M = matched(W, has);
  return extraSpans(W, has, M).flatMap(([a, b]) => {
    const H = W.filter(w => w.t >= a && w.t <= b && !M.hit.has(w));
    let R = byOrder(writeOut(H, L), L);
    /* 旁边没对上的那句，字被拉散在这一截里：头上或者尾上的这句就是它，不用再补 */
    const p = has.findLast(x => x.t <= a + 0.6),
      n = has.find(x => x.t > a + 0.6 && lastOf(x.wt || [x.t]) >= b - 0.6),
      own = (x, r) => x && r && !M.ok.has(x) && L[r.old] && L[r.old].text === x.text;
    if (own(p, R[0])) R = R.slice(1);
    if (own(n, lastOf(R))) R = R.slice(0, -1);
    if (!R.length) return [];
    const P = R.map(x => x.p ?? 1);
    return [{ a: Math.max(0, R[0].t - 0.2), b, n: H.length, p: P.reduce((s, v) => s + v, 0) / P.length, L: R.map(({ p, ...x }) => x) }];
  });
}
/* 没听清的一句，唱的其实是什么。和贴的差得远、又听得清楚才说。z 是前一句唱完的时间，next 是后一句开头 */
function heardAs(W, x, z, next) {
  if (!x.weak || x.t == null) return '';
  const H = W.filter(w => w.t >= Math.max(x.t - 0.4, z + 0.25) && w.t < Math.min(lastOf(x.wt || [x.t]) + 0.8, next)),
    k = H.flatMap(w => soundKey(w.w));
  if (H.length < 3 || H.reduce((s, w) => s + w.p, 0) / H.length < 0.55) return '';
  return findIn(soundKey(x.text), k).s < 0.5 ? draftLine(H).text : '';
}
/* 听到的字 W 按歌的时间记，歌词的时间没算整体挪动，先换成一样的 */
function compareSung(W) {
  const V = W.map(w => ({ ...w, t: w.t - S.off })),
    no = (S.miss || []).filter(m => m.no),
    over = (m, q) => Math.min(m.b, q.b) - Math.max(m.a, q.a) > (m.b - m.a) * 0.5;
  S.lines.forEach((x, i) => {
    const p = S.lines[i - 1],
      h = heardAs(V, x, p?.t == null ? -9 : lastOf(p.wt || [p.t]), S.lines[i + 1]?.t ?? 1e9);
    if (h) x.hear = h;
    else delete x.hear;
  });
  S.miss = [...no, ...missedIn(V, S.lines).filter(m => !no.some(q => over(m, q)))].sort((a, b) => a.a - b.a);
}
/* 还没处理的。后来自己补过歌词、或者不在现在这一段里的，不再提 */
const missNow = clip =>
  (S.miss || []).filter(m => {
    const a = m.a + S.off,
      b = m.b + S.off,
      T = S.lines.flatMap(x => (x.t == null ? [] : x.wt || [x.t])).filter(t => t >= m.a - 0.3 && t <= m.b + 0.3);
    return !m.no && a < dur && b > 0 && T.length < m.n * 0.6 && (!clip || (b > clip.a && a < clip.b));
  });
/* 把补的句子放进去，txt 一行一句，可能被人改过。返回要重新听的句子编号：新加的，还有字被拉散到这里的 */
function fillMiss(m, txt) {
  const T = txt
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean),
    left = m.L.slice(),
    N = T.map(text => {
      const k = left.findIndex(x => x.text === text),
        q = k < 0 ? null : left.splice(0, k + 1).pop();
      return { text, tr: q?.tr || '', t: q ? q.t : null, wt: q?.wt || null, ...(q?.ok ? {} : { wrote: 1 }) };
    });
  if (!N.length) return null;
  const at = S.lines.findLastIndex(x => x.t != null && x.t <= m.a + 0.3) + 1,
    p = S.lines[at - 1],
    n = S.lines[at],
    from = N.map(x => S.lines.find(q => q.text === x.text)),
    /* 补了一大段的单独算一段；只有一两句的，跟着前面那段 */
    own = N.length > 2 || !p,
    look = styleOf(from.find(Boolean) || p || n || {});
  /* 重复的那句是副歌，这一段也是副歌 */
  look.cho = from.filter(x => x?.cho).length * 2 > N.length;
  delete look.pick;
  delete look.fx;
  const split = own && p && n && p.sec === n.sec,
    sec = own ? (p ? p.sec + 1 : 0) : p.sec,
    push = own ? (split ? 2 : 1) : 0;
  S.lines.forEach((x, i) => i >= at && (x.sec += push));
  N.forEach((x, k) => {
    if (own) Object.assign(x, look);
    else Object.assign(x, styleOf(p));
    if (from[k]?.who != null) x.who = from[k].who;
    x.sec = sec;
  });
  S.lines.splice(at, 0, ...N);
  S.miss = S.miss.filter(x => x !== m);
  const redo = new Set(N.map((_, k) => at + k));
  for (const i of [at - 1, at + N.length]) {
    const x = S.lines[i];
    if (x && !x.fix && x.t != null && (x.wt || [x.t]).some(t => t > m.a && t < m.b)) redo.add(i);
  }
  return redo;
}
