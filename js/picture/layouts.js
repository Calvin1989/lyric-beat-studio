/* 一句话怎么排。make(words, o) 返回 { z 字号, h 总高, items }，每个 item：x y 中心位置，q 宽，m 相对字号的倍数，r 旋转。
   o：k 字体，mw/mh 能用的宽高，lh 行距，max 最大字号。live 为真的排法，字的位置会随时间变，由 dyn(o, t) 给出 */
const wide_ = () => cv.width > cv.height;
function widthOf(w, k, c) {
  g.font = font(k, 100, c);
  return (g.measureText(w.w).width / 100) * sizeOf(w);
}
/* 按自己定的换行分开。没定过的返回空 */
function brokenAt(words) {
  if (!words.some((w, i) => i && w.br)) return null;
  const R = [[]];
  words.forEach((w, i) => (i && w.br ? R.push([w]) : lastOf(R).push(w)));
  return R;
}
/* 把词分成差不多长的几行，自己定过换行的照自己定的 */
function rowsOf(words, n) {
  const own = brokenAt(words);
  if (own) return own;
  const L = words.map(w => w.w.length + 1),
    T = L.reduce((a, b) => a + b, 0),
    per = T / n,
    R = [[]];
  let s = 0;
  words.forEach((w, i) => {
    const r = lastOf(R);
    if (r.length && !w.gl && R.length < n && s + (L[i] + (words[i + 1] && words[i + 1].gl ? L[i + 1] : 0)) / 2 > per * R.length)
      R.push([w]);
    else r.push(w);
    s += L[i];
  });
  return R;
}
const chars = W => W.reduce((a, w) => a + w.w.length + 1, 0),
  linesFor = (W, per) => clamp(Math.round(chars(W) / per), 1, W.length);
/* 按行排：fill 每行都撑满同样的宽度；align c 居中 l 靠左 alt 左右交替 step 阶梯 */
function byRows(R, { k, mw, mh, lh, max }, { fill = false, align = 'c', cap = 2.3 } = {}) {
  const cx = R.some(r => r.some(w => isC(w.w))),
    sp = Math.max(
      0.24,
      (() => {
        g.font = font(k, 100, cx);
        return g.measureText(' ').width / 100;
      })()
    ),
    W = R.map(r => r.map(w => widthOf(w, k, cx))),
    len = W.map((a, j) => a.reduce((s, q, i) => s + q + (i && R[j][i].sp ? sp : 0), 0));
  const room_ = align === 'step' ? mw * 0.74 : align === 'alt' ? mw * 0.86 : mw;
  let Z = len.map(l => Math.min(max, room_ / l));
  const lo = Math.min(...Z);
  Z = Z.map(z => (fill ? Math.min(z, lo * cap) : lo));
  /* 一行里有放大的字，这一行就要高一点，不然会压到上下两行。汉字占满格子，要让得更多 */
  const up = R.map(r => lh * Math.max(1, ...r.map(w => sizeOf(w) * (cx ? 0.97 : 0.86)))),
    tot = Z.reduce((a, z, j) => a + z * up[j], 0),
    f = Math.min(1, mh / tot);
  Z = Z.map(z => z * f);
  const z = Math.max(...Z),
    h = Z.reduce((a, q, j) => a + q * up[j], 0),
    big = Math.max(...len.map((l, j) => l * Z[j])),
    items = [];
  let y = -h / 2;
  R.forEach((r, j) => {
    const s = Z[j],
      w = len[j] * s,
      n = R.length,
      x0 =
        align === 'l'
          ? -big / 2
          : align === 'alt'
            ? j % 2
              ? (mw / 2) * 0.96 - w
              : (-mw / 2) * 0.96
            : align === 'step'
              ? n > 1
                ? -mw / 2 + ((mw - big) * j) / (n - 1)
                : -w / 2
              : -w / 2;
    let x = x0;
    r.forEach((q, i) => {
      const u = W[j][i] * s;
      if (i && q.sp) x += sp * s;
      items.push({ w: q, x: x + u / 2, y: y + (s * up[j]) / 2, q: u, c: cx, m: s / z, row: j });
      x += u;
    });
    y += s * up[j];
  });
  return { z, h, items };
}
/* 竖排的一列列：自己定过换行的照自己定的，不然每列最多 per 个字 */
const colsOf = (W, per) => brokenAt(W) || Array.from({ length: Math.ceil(W.length / per) }, (_, c) => W.slice(c * per, (c + 1) * per));
const LAYOUTS = {
  block: { n: '居中成块', make: null },
  fill: { n: '满排海报', make: (W, o) => byRows(rowsOf(W, linesFor(W, wide_() ? 13 : 9)), { ...o, lh: 0.98 }, { fill: true }) },
  left: { n: '靠左对齐', make: (W, o) => byRows(rowsOf(W, linesFor(W, wide_() ? 13 : 9)), o, { align: 'l' }) },
  sides: {
    n: '左右错开',
    make: (W, o) => byRows(rowsOf(W, Math.max(Math.min(2, W.length), linesFor(W, wide_() ? 13 : 10))), o, { align: 'alt' })
  },
  steps: { n: '阶梯', make: (W, o) => byRows(rowsOf(W, Math.min(W.length, Math.max(3, linesFor(W, 11)))), o, { align: 'step' }) },
  tower: {
    n: '一词一行',
    make: (W, o) => byRows(rowsOf(W, Math.min(W.length, wide_() ? 4 : 6)), { ...o, lh: 0.96 }, { fill: true, cap: 1.7 })
  },
  key: {
    n: '一个词特别大',
    make: (W, o) => {
      if (brokenAt(W)) return LAYOUTS.fill.make(W, o);
      let b = 0,
        v = -1;
      W.forEach((w, i) => {
        const s =
          (w.em ? 50 : 0) +
          (w.fx ? 8 : 0) +
          Math.min(9, keyOf(w.w).length) +
          (/^(the|and|with|that|this|they|when|your|have|from|were|been|into|just|what|then)$/i.test(w.w) ? -6 : 0) +
          i * 0.01;
        if (s > v) {
          v = s;
          b = i;
        }
      });
      const R = [W.slice(0, b), [W[b]], W.slice(b + 1)].filter(r => r.length);
      return byRows(
        R.flatMap(r => (r.length > 1 && chars(r) > 26 ? rowsOf(r, 2) : [r])),
        { ...o, lh: 1 },
        { fill: true, cap: 2.8 }
      );
    }
  },
  arc: {
    n: '弧形',
    make: (W, o) => {
      const c = byRows(rowsOf(W, linesFor(W, wide_() ? 24 : 15)), { ...o, mw: o.mw * 0.92, mh: o.mh * 0.74 }),
        R = o.mw * 0.78,
        y0 = (R * (1 - Math.cos((o.mw * 0.46) / R))) / 2;
      for (const q of c.items) {
        const a = q.x / R;
        q.r = a;
        q.x = Math.sin(a) * (R - q.y);
        q.y = q.y + (1 - Math.cos(a)) * R - y0;
      }
      c.h += y0 * 2;
      return c;
    }
  },
  snake: {
    n: '波浪线',
    make: (W, o) => {
      const c = byRows(rowsOf(W, linesFor(W, wide_() ? 20 : 13)), { ...o, mh: o.mh * 0.74 }),
        A = o.mh * 0.09;
      for (const q of c.items) {
        const a = (q.x / o.mw) * 6.6 + q.row;
        q.y += Math.sin(a) * A;
        q.r = (Math.cos(a) * A * 6.6) / o.mw;
      }
      c.h += A * 2;
      return c;
    }
  },
  toss: {
    n: '随手散落',
    make: (W, o) => {
      const c = byRows(rowsOf(W, linesFor(W, wide_() ? 14 : 9)), { ...o, mw: o.mw * 0.9, lh: o.lh * 1.16 });
      c.items.forEach((q, i) => {
        const s = keyOf(q.w.w).length * 7 + i * 3;
        q.r = (rnd(s) - 0.5) * 0.3;
        q.y += (rnd(s + 2) - 0.5) * c.z * q.m * 0.24;
        const u = 0.86 + 0.2 * rnd(s + 4);
        q.m *= u;
        q.q *= u;
      });
      return c;
    }
  },
  /* 一次只留一小组词，唱到哪组换哪组 */
  single: {
    n: '一词一屏',
    live: true,
    make: (W, o) => {
      const G = [[]];
      for (const w of W) {
        const c = lastOf(G),
          full = c.length && (w.t - c[0].t > 0.42 || chars(c) + w.w.length > (wide_() ? 15 : 10));
        if (c.length && (w.br || (full && !(w.gl && w.t - lastOf(c).t < 0.6)))) G.push([w]);
        else c.push(w);
      }
      const P = G.map(r => byRows(rowsOf(r, linesFor(r, 9)), { ...o, max: o.max * 1.5 }));
      const Z = Math.max(...P.map(c => c.z)),
        items = P.flatMap((c, j) => c.items.map(q => ({ ...q, m: (q.m * c.z) / Z, a: G[j][0].t, z_: G[j + 1] ? G[j + 1][0].t : 1e9 })));
      return { z: Z, h: Math.max(...P.map(c => c.h)), items };
    },
    dyn: (q, t) => ({
      al: t < q.z_ ? 1 : clamp(1 - (t - q.z_) / 0.12),
      s: t < q.z_ ? 1 : 1 + (t - q.z_) * 2,
      hide: t > q.z_ + 0.12 || t < q.a - 0.01
    })
  },
  /* 一长条，镜头跟着唱到的词走 */
  track: {
    n: '镜头跟着走',
    live: true,
    make: (W, o) => {
      const c = byRows([W], {
        ...o,
        mw: 1e6,
        max: Math.min(o.max * 1.15, o.mh * 0.62, o.mw / Math.max(3.2, Math.max(...W.map(w => w.w.length)) * 0.62))
      });
      c.items.forEach((q, i) => {
        q.nx = c.items[i + 1];
        q.r = (rnd(i * 5 + 1) - 0.5) * 0.05;
        q.y += (i % 2 ? 1 : -1) * c.z * 0.09;
      });
      c.all = c.items;
      for (const q of c.items) q.all = c.items;
      return c;
    },
    dyn: (q, t) => {
      const A = q.all,
        n = Math.max(0, A.filter(p => p.w.t <= t).length - 1),
        c = A[n],
        p = A[n - 1],
        k = p ? out((t - c.w.t) / 0.3) : 1,
        x = p ? p.x + (c.x - p.x) * k : c.x;
      return { x: -x, al: q === c ? 1 : q.w.t <= t ? 0.34 : 0.16, ghost: true };
    }
  },
  /* 像片尾字幕一样往上走，正在唱的一行最大 */
  reel: {
    n: '一行行往上推',
    live: true,
    make: (W, o) => {
      const c = byRows(rowsOf(W, Math.max(Math.min(2, W.length), linesFor(W, wide_() ? 14 : 9))), {
        ...o,
        mh: 1e6,
        max: Math.min(o.max, o.mh * 0.42)
      });
      for (const q of c.items) {
        q.first = c.items.filter(p => p.row === q.row)[0].w.t;
        q.starts = [...new Set(c.items.map(p => p.row))].map(r => c.items.find(p => p.row === r).w.t);
        q.lh = c.z * 1.12;
        q.y0 = q.y;
      }
      c.h = Math.min(o.mh, c.z * 3);
      return c;
    },
    dyn: (q, t) => {
      const n = Math.max(0, q.starts.filter(a => a <= t).length - 1),
        k = out((t - q.starts[n]) / 0.3),
        at = n ? n - 1 + k : 0,
        d = q.row - at,
        s = 1 - 0.42 * Math.min(1, Math.abs(d));
      return { x: q.x * (s - 1), y: d * q.lh * 0.9 - q.y0, s, al: d < -1.6 ? 0 : 1 - 0.62 * Math.min(1, Math.abs(d)) };
    }
  },
  /* 竖排书信：每列从同一高度起头，从右往左 */
  column: {
    n: '竖排书信',
    make: (W, o) => {
      if (W.filter(w => isC(w.w)).length < W.length * 0.7) return LAYOUTS.left.make(W, o);
      W = W.filter(w => hasWord(w.w));
      const n = W.length,
        C = colsOf(W, Math.ceil(n / Math.ceil(n / (wide_() ? 5 : 7)))),
        cols = C.length,
        per = Math.max(...C.map(c => c.length)),
        z = Math.min(o.max, o.mh / per / 1.1, o.mw / cols / 1.7);
      return {
        z,
        h: per * z * 1.1,
        items: C.flatMap((L, c) =>
          L.map((w, r) => ({
            w,
            s: noPunct(w.w),
            x: ((cols - 1) / 2 - c) * z * 1.7,
            y: (r - (per - 1) / 2) * z * 1.1,
            q: z,
            c: true,
            m: 1
          }))
        )
      };
    }
  },
  /* 中文竖排，从右往左；英文没法竖着念，就一词一行 */
  down: {
    n: '竖排（中文）',
    make: (W, o) => {
      if (W.filter(w => isC(w.w)).length < W.length * 0.7) return LAYOUTS.tower.make(W, o);
      const n = W.length,
        C = colsOf(W, Math.min(n, Math.max(4, Math.ceil(n / Math.max(1, Math.round(n / 7)))))),
        cols = C.length,
        per = Math.max(...C.map(c => c.length)),
        z = Math.min(o.max, o.mh / per / 1.08, o.mw / cols / 1.35);
      return {
        z,
        h: per * z * 1.08,
        items: C.flatMap((L, c) =>
          L.map((w, r) => ({
            w,
            x: ((cols - 1) / 2 - c) * z * 1.35,
            y: (r - (per - 1) / 2) * z * 1.08 + (c % 2) * z * 0.3,
            q: z,
            c: true,
            m: 1
          }))
        )
      };
    }
  }
};
function arrange(id, key, W, o) {
  const L = LAYOUTS[id];
  if (!L || !L.make || W.length < 2) return fit(key, W, o.k, o.mw, o.mh, o.lh, o.max);
  const k = fk(o.k),
    ck = [
      'L',
      id,
      key,
      k,
      cv.width,
      Math.round(o.mh),
      Math.round(o.mw),
      W.map(w => (w.em ? w.em[0] : '') + (id === 'single' ? w.t.toFixed(2) : '')).join()
    ].join('|');
  let c = cache.get(ck);
  if (!c) {
    c = L.make(W, { ...o, k });
    cache.set(ck, c);
  }
  return c;
}
