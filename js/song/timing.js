/* 改时间的算法：移动一句、改头尾、挪一个词。只改数据，不碰页面 */
/* 两个词至少隔开 0.07 秒，挤在一起的往后让。直接改 W，也返回它 */
function apart(W) {
  for (let k = 1; k < W.length; k++) W[k] = Math.max(W[k], W[k - 1] + 0.07);
  return W;
}
/* 开头定死在 a，最后一个词不晚过 z：超了就按比例收回来。z 为空就不管结尾 */
function fitIn(W, a, z) {
  W[0] = a;
  apart(W);
  const l = lastOf(W);
  if (z != null && l > z && W.length > 1) {
    const f = Math.max(0.07 * (W.length - 1), z - a) / (l - a);
    for (let k = 1; k < W.length; k++) W[k] = a + (W[k] - a) * f;
  }
  return W;
}
/* 第 t 秒唱到哪一句 */
const lineAt = t => {
  let x = null;
  for (const s of show) {
    if (s.t > t) break;
    x = s;
  }
  return x;
};
/* 一句能活动的范围：不压到前一句的最后一个词，也不越过后一句的开头 */
function room(s) {
  const n = show.indexOf(s),
    p = show[n - 1],
    q = show[n + 1];
  return { lo: Math.min(s.t, p ? p.W[p.W.length - 1].t + 0.12 : 0), hi: Math.max(s.W[s.W.length - 1].t + 0.12, q ? q.t : dur) };
}
const mark = L => {
  delete L.hear;
  L.weak = false;
  L.fix = true;
};
/* 记下这一句和前后两句现在的样子。之后每一步都从这份记录算起，拖回来就能完全复原 */
function shot(i) {
  const n = show.findIndex(q => q.i === i);
  if (n < 0) return null;
  const f = q =>
    q && {
      i: q.i,
      t: q.t,
      end: q.end,
      W: q.W.map(w => w.t),
      e: S.lines[q.i].e,
      raw: [S.lines[q.i].t, S.lines[q.i].wt && S.lines[q.i].wt.slice()]
    };
  return { s: f(show[n]), p: f(show[n - 1]), n: f(show[n + 1]) };
}
/* 放好这一句。碰到旁边的句子时，只把旁边那句靠近的一头挤一点，它远的一头不动；没碰到就完全不碰它 */
function place(B, W, E) {
  const { s, p, n } = B,
    o = S.off,
    L = S.lines[s.i],
    N = W.length,
    g1 = 0.1,
    lo = p ? p.t + 0.09 * p.W.length + g1 : 0,
    hi = n ? (n.W.length > 1 ? lastOf(n.W) - 0.09 * (n.W.length - 1) : Math.max(n.t, n.end - 0.4)) - g1 : dur - 0.1;
  W = W.slice();
  for (let k = 0; k < N; k++) W[k] = Math.max(W[k], lo + 0.07 * k, k ? W[k - 1] + 0.07 : 0);
  for (let k = N - 1; k >= 0; k--) W[k] = Math.min(W[k], hi - 0.07 * (N - 1 - k), k < N - 1 ? W[k + 1] - 0.07 : 1e9);
  if (E != null) E = clamp(E, lastOf(W) + 0.1, n ? hi + g1 : dur);
  L.t = W[0] - o;
  L.wt = W.map(w => w - o);
  L.e = E == null ? null : E - o;
  mark(L);
  const r = { p: 0, n: 0 };
  if (p) {
    const P = S.lines[p.i],
      z = lastOf(p.W);
    P.t = p.raw[0];
    P.wt = p.raw[1] && p.raw[1].slice();
    if (p.W.length > 1 && z > W[0] - g1) {
      const f = (W[0] - g1 - p.t) / (z - p.t);
      P.wt = p.W.map(w => p.t + (w - p.t) * f - o);
      r.p = z - (W[0] - g1);
    }
  }
  if (n) {
    const Q = S.lines[n.i],
      need = Math.max(lastOf(W) + g1, E ?? 0),
      z = lastOf(n.W);
    Q.t = n.raw[0];
    Q.wt = n.raw[1] && n.raw[1].slice();
    if (n.t < need - 1e-6) {
      const f = n.W.length > 1 ? (z - need) / (z - n.t) : 0;
      Q.wt = n.W.map(w => (n.W.length > 1 ? need + (w - n.t) * f : need) - o);
      Q.t = need - o;
      r.n = need - n.t;
    }
  }
  bus.emit('push', r);
  return r;
}
/* 移动整句 */
function moveTo(B, d) {
  place(
    B,
    B.s.W.map(w => w + d),
    B.s.e == null ? null : B.s.end + d
  );
}
/* 改结束时间：句尾留白够就只动留白，不够时整句的词跟着变紧或放慢 */
function endTo(B, E) {
  const { t, W, end } = B.s,
    z = lastOf(W),
    tail = end - z,
    keep = Math.min(tail, 0.3);
  E = Math.max(E, t + 0.1 * W.length + 0.1);
  let y = z;
  if (E < z + keep) y = E - keep;
  else if (tail <= 0.6 && E > end) y = E - tail;
  const f = z > t ? Math.max(0.07 * W.length, y - t) / (z - t) : 1;
  place(
    B,
    W.map(w => t + (w - t) * f),
    E
  );
}
/* 改开始时间：只动第一个词；碰到后面的词时，后面的词才跟着收紧 */
function startTo(B, t) {
  const { W, end, e } = B.s,
    z = lastOf(W);
  t = Math.min(t, W.length > 1 ? z - 0.08 * (W.length - 1) : end - 0.15);
  const R = W.length > 1 && t > W[1] - 0.1 ? W.map(w => t + ((w - W[0]) * (z - t)) / (z - W[0])) : [t, ...W.slice(1)];
  place(B, R, e == null ? null : end);
}
/* 移动一个词：碰到相邻的词就推着它走 */
function wordTo(B, k, t) {
  const W = B.s.W.slice();
  W[k] = t;
  for (let j = k + 1; j < W.length; j++) W[j] = Math.max(W[j], W[j - 1] + 0.07);
  for (let j = k - 1; j >= 0; j--) W[j] = Math.min(W[j], W[j + 1] - 0.07);
  place(B, W, B.s.e == null ? null : Math.max(B.s.end, lastOf(W) + 0.1));
}
/* 一次挪好几句：选中的几句，或者一句和它后面所有的。先记下原样和前后能挪多远，之后每一步都从原样算起 */
function groupShot(I) {
  const on = new Set(I),
    R = [];
  let lo = -1e9,
    hi = 1e9;
  show.forEach((q, n) => {
    if (!on.has(q.i)) return;
    const p = show[n - 1],
      x = show[n + 1];
    if (!p || !on.has(p.i)) lo = Math.max(lo, (p ? lastOf(p.W).t + 0.1 : 0) - q.t);
    if (!x || !on.has(x.i)) hi = Math.min(hi, (x ? x.t - 0.1 : dur - 0.2) - lastOf(q.W).t);
    R.push({ i: q.i, t: q.t, wt: q.W.map(w => w.t), e: S.lines[q.i].e });
  });
  return { R, lo: Math.min(0, lo), hi: Math.max(0, hi) };
}
function groupTo(G, d) {
  d = clamp(d, G.lo, G.hi);
  for (const b of G.R) {
    const L = S.lines[b.i];
    L.t = b.t + d - S.off;
    L.wt = b.wt.map(w => w + d - S.off);
    L.e = b.e == null ? null : b.e + d;
    if (b.i === sel) mark(L);
  }
  bus.emit('push', { p: 0, n: 0 });
}
/* 整首歌的时间一起换算。f 把旧的秒数换成新的 */
function mapTimes(f) {
  const o = S.off,
    m = t => (t == null ? t : Math.max(0, f(t + o)) - o);
  for (const x of S.lines) {
    x.t = m(x.t);
    if (x.wt) x.wt = x.wt.map(m);
    if (x.e != null) x.e = m(x.e);
    if (x.end != null) x.end = m(x.end);
    if (x.bgt) x.bgt = x.bgt.map(f);
  }
  for (const q of S.miss || []) {
    [q.a, q.b] = [m(q.a), m(q.b)];
    for (const x of q.L) {
      x.t = m(x.t);
      if (x.wt) x.wt = x.wt.map(m);
    }
  }
  const cut = c => {
    if (!c) return null;
    const a = clamp(f(c.a), 0, dur),
      b = clamp(f(c.b), 0, dur);
    return b - a >= 3 ? { a, b } : null;
  };
  S.clip = cut(S.clip);
  if (S.down != null) S.down = f(S.down);
  for (const o of S.outs || []) o.clip = cut(o.clip);
  for (const q of [S.base, ...(S.outs || []).map(o => o.look)]) for (const x of q?.lines || []) if (x.bgt) x.bgt = x.bgt.map(f);
}
/* 单独拖过的词记下来，之后重新听这句时不动它 */
function pinWord(i, k) {
  const L = S.lines[i];
  if (L) {
    L.pin = { ...(L.pin || {}), [k]: 1 };
    commit(true);
  }
}
/* 没听清的句子 */
const weakLines = () => show.filter(s => S.lines[s.i].weak).map(s => s.i);

/* 简洁模式只动本句。不能完整移动时明确拒绝，避免联动改掉相邻歌词。 */
function moveSingle(i, delta) {
  const B = shot(i);
  if (!B) return false;
  const {s, p, n} = B, L = S.lines[i];
  if (s.t + delta < (p ? Math.max(lastOf(p.W) + 0.1, p.e == null ? 0 : p.end) : 0) - 1e-6 ||
      Math.max(lastOf(s.W) + 0.1, s.e == null ? 0 : s.end) + delta > (n ? n.t : dur) + 1e-6) return false;
  L.t = s.t + delta - S.off;
  L.wt = s.W.map(t => t + delta - S.off);
  if (L.e != null) L.e += delta;
  mark(L);
  return true;
}
