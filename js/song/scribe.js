/* 听写：没有歌词时，用对时间的那两个模型，把听到的字写出来当草稿。
   模型给出的是每 0.04 秒最像哪个字，这里从里面找出最通顺的一串，再按停顿分成一句一句。
   写出来的一定有错字，所以每个字都带着把握 p 和几个备选 alt，给人改的时候用 */
/* 中文词表把每个字拆成 3 个字节，每个字节写成一个符号。返回 256 个符号，第几个就代表哪个字节。听写和对时间都用 */
function byteSigns() {
  return [
    [256, 32],
    [32, 95],
    [288, 18],
    [308, 11],
    [321, 8],
    [330, 53],
    [384, 39]
  ].flatMap(([a, n]) => Array.from({ length: n }, (_, i) => String.fromCharCode(a + i)));
}
/* scribe 在后台线程里跑，和 bits、fft、byteSigns 一样整个转成文本放进去，所以不能用别的东西。
   m：lp 每格每个词元的分数（-8 倍对数概率），T 几格，V 每格几个，blk 停顿是第几个，
      zh { tokens, same }，en { tokens, at 英文词表从第几个开始 }。
   返回一串词：w 字，t 第几秒，p 把握，alt 备选，en 是不是英文 */
function scribe(m) {
  const { lp, T, V, blk } = m,
    pr = v => Math.exp(-v / 8),
    KEEP = 12;
  /* 只写常用字：国标一级字随便用，二级字要更有把握，生僻字和繁体字不要 */
  const rank = new Map();
  if (m.zh) {
    const D = new TextDecoder('gbk');
    for (let a = 0xb0; a <= 0xf7; a++)
      for (let b = 0xa1; b <= 0xfe; b++) {
        const c = D.decode(Uint8Array.of(a, b));
        if (c.length === 1 && c >= '\u3400' && c <= '\u9fff') rank.set(c, a < 0xd8 ? 1 : 0.15);
      }
  }
  /* 常用的 900 多个字是一个词元，别的字要两三个词元拼起来 */
  const byte = new Map(byteSigns().map((c, i) => [c, i])),
    parts = m.zh
      ? m.zh.tokens.map(t => {
          const b = [...t.replace('▁', '')].map(c => byte.get(c));
          return t[0] === '<' || !b.length || b.includes(undefined) ? null : { head: t[0] === '▁', b };
        })
      : [],
    utf = new TextDecoder(),
    whole = parts.map(q => (q && q.head && q.b.length === 3 ? utf.decode(Uint8Array.from(q.b)) : ''));
  /* 同音字，给人挑的时候用 */
  const twins = new Map();
  if (m.zh) for (const s of m.zh.same.split(' ')) for (const c of s) if (!twins.has(c)) twins.set(c, s);

  /* 从第 a 格到第 b 格，同时留着最有可能的几种写法往下走。n 是一种写法的最后一个词元，顺着 up 往回就是整串 */
  function beam(a, b, zh) {
    const at = zh ? 0 : m.en.at,
      size = (zh ? m.zh : m.en).tokens.length,
      skip = zh ? blk : m.en.at + size - 1,
      root = { up: null, k: -1, open: [], to: new Map() };
    const next = (n, k, t, p) => {
      let c = n.to.get(k);
      if (c === undefined) {
        c = null;
        if (!zh) c = { up: n, k, t, p, open: [], to: new Map() };
        else {
          const q = parts[k];
          if (q && q.head === !n.open.length) {
            const B = [...n.open, ...q.b],
              ch = B.length === 3 ? utf.decode(Uint8Array.from(B)) : '';
            if (ch ? rank.has(ch) : B.length < 3 && (B[0] & 0xf0) === 0xe0) c = { up: n, k, t, p, ch, open: ch ? [] : B, to: new Map() };
          }
        }
        n.to.set(k, c);
      } else if (c && p > c.p) {
        /* 前奏里隐约像，真唱到时才清楚：时间跟着最清楚的那一刻走 */
        if (t - c.t > 3) c.t = t;
        c.p = p;
      }
      return c;
    };
    let A = [[root, 1, 0]];
    for (let t = a; t < b; t++) {
      const o = t * V,
        z = pr(lp[o + blk]),
        N = new Map(),
        add = (n, x, y) => {
          const q = N.get(n);
          if (q) {
            q[1] += x;
            q[2] += y;
          } else N.set(n, [n, x, y]);
        },
        C = [];
      for (let k = 0; k < size; k++) if (at + k !== skip && lp[o + at + k] < 40) C.push(k);
      for (const [n, x, y] of A) {
        add(n, (x + y) * z, n.k < 0 ? 0 : y * pr(lp[o + at + n.k]));
        for (const k of C) {
          const p = pr(lp[o + at + k]),
            c = next(n, k, t, p);
          if (c) add(c, 0, p * (c.ch ? rank.get(c.ch) : 1) * (k === n.k ? x : x + y));
        }
      }
      /* 一个字拼到一半就没有下文的，不要；拼完整的至少留一种 */
      const B = [...N.values()].filter(q => !q[0].open.length || t - q[0].t < 6).sort((p, q) => q[1] + q[2] - p[1] - p[2]);
      A = B.slice(0, KEEP);
      if (A.every(q => q[0].open.length)) A.push(B.find(q => !q[0].open.length));
      const s = A[0][1] + A[0][2] || 1;
      for (const q of A) {
        q[1] /= s;
        q[2] /= s;
      }
    }
    const R = [];
    for (let n = (A.find(q => !q[0].open.length) || A[0])[0]; n && n.up; n = n.up) R.push(n);
    return R.reverse();
  }
  /* 这个字还可能是什么：先看模型那一刻还想到了哪些，再补上同音字 */
  function others(ch, a) {
    const M = new Map();
    for (let t = a; t <= Math.min(T - 1, a + 2); t++)
      whole.forEach((c, k) => {
        const v = c && c !== ch && rank.has(c) ? lp[t * V + k] : 255;
        if (v < 52) M.set(c, Math.min(v, M.get(c) ?? 255));
      });
    const A = [...M].sort((x, y) => x[1] - y[1]).map(x => x[0]);
    for (const c of twins.get(ch) || '') if (c !== ch && rank.get(c) === 1 && !A.includes(c)) A.push(c);
    return A.slice(0, 8).join('');
  }
  const wordsOf_ = (a, b, zh) => {
    const N = beam(a, b, zh);
    /* 拼起来的字，从第一块算起，把握取最小的那块 */
    if (zh)
      return N.filter(n => n.ch).map(n => {
        let { t, p } = n;
        for (let q = n.up; q.open.length; q = q.up) {
          t = Math.min(t, q.t);
          p = Math.min(p, q.p);
        }
        return { w: n.ch, t: t * 0.04, p, alt: p < 0.8 ? others(n.ch, t) : '' };
      });
    /* 英文：带 ▁ 的词元是一个词的开头 */
    const R = [];
    for (const n of N) {
      const s = m.en.tokens[n.k];
      if (/^</.test(s)) continue;
      if (s[0] === '▁' || !R.length) R.push({ w: s.replace('▁', ''), t: n.t * 0.04, p: n.p, alt: '', en: true });
      else {
        const q = R[R.length - 1];
        q.w += s;
        q.p = Math.min(q.p, n.p);
      }
    }
    for (const q of R) if (/^i('|$)/.test(q.w)) q.w = 'I' + q.w.slice(1);
    return R.filter(q => /[a-z]/i.test(q.w));
  };
  /* 时间只许往后走 */
  const inOrder = R => {
    for (let i = R.length - 2; i >= 0; i--) R[i].t = Math.min(R[i].t, R[i + 1].t);
    return R;
  };
  if (!m.zh || !m.en) return inOrder(wordsOf_(0, T, !!m.zh));
  /* 中英混唱：先分出哪一段唱的是哪种。换来换去要有足够的把握，零星一个字不算 */
  const TURN = 9,
    from = [];
  let s = [0, 0];
  for (let t = 0; t < T; t++) {
    const o = t * V;
    let a = lp[o + blk],
      b = a;
    for (let k = 1; k < m.zh.tokens.length; k++) if (lp[o + k] < a) a = lp[o + k];
    for (let k = 0; k < m.en.tokens.length - 1; k++) if (lp[o + m.en.at + k] < b) b = lp[o + m.en.at + k];
    from.push([s[1] + TURN < s[0] ? 1 : 0, s[0] + TURN < s[1] ? 0 : 1]);
    s = [Math.min(s[0], s[1] + TURN) + a / 8, Math.min(s[1], s[0] + TURN) + b / 8];
  }
  const lang = Array(T);
  for (let t = T - 1, q = s[0] <= s[1] ? 0 : 1; t >= 0; t--) {
    lang[t] = q;
    q = from[t][q];
  }
  const R = [];
  for (let a = 0, t = 1; t <= T; t++)
    if (t === T || lang[t] !== lang[a]) {
      R.push(...wordsOf_(a, t, !lang[a]));
      a = t;
    }
  return inOrder(R);
}
/* 分成一句一句。停得久的地方多半是句尾，但慢歌一个字也能拖很久，所以和这首歌平常的快慢比；
   一句太短、太长、把一个词拆开，都要扣分，从所有分法里挑扣得最少的 */
function cutLines(W) {
  const n = W.length;
  if (!n) return [];
  const G = W.map((w, i) => (i + 1 < n ? W[i + 1].t - w.t : 9)),
    mid = [...G].sort((a, b) => a - b)[Math.floor(n / 2)] || 0.3,
    g = clamp(mid, 0.18, 0.6),
    size = w => (w.en ? 1.3 : 1),
    inWord = new Set();
  /* 哪些地方在一个词中间 */
  let s = '';
  const at = W.map(w => {
    const a = s.length;
    s += w.w;
    return a;
  });
  if (SEG) {
    const c = cutsOf(s);
    at.forEach((a, i) => i && !W[i].en && !W[i - 1].en && !c.has(a) && inWord.add(i));
  }
  const best = [0],
    from = [0];
  for (let j = 1; j <= n; j++) {
    best[j] = Infinity;
    let len = 0,
      hole = 0;
    for (let i = j - 1; i >= 0; i--) {
      len += size(W[i]);
      if (len > 22 && j - i > 1) break;
      if (i < j - 1) hole += Math.max(0, G[i] / g - 2.1) * 3 + (G[i] > 2.2 ? 6 : 0);
      const v =
        best[i] +
        hole +
        Math.max(0, 4 - len) * 1.2 +
        Math.max(0, len - 11) * 0.7 +
        2.2 -
        Math.min(3, G[j - 1] / g / 2) +
        (inWord.has(j) ? 2.5 : 0);
      if (v < best[j]) {
        best[j] = v;
        from[j] = i;
      }
    }
  }
  const R = [];
  for (let j = n; j > 0; j = from[j]) R.unshift(W.slice(from[j], j));
  /* 前奏、间奏里偶尔冒出来的一两个没把握的字，不是歌词 */
  return R.filter(L => L.length > 2 || L.some(w => w.p > 0.6));
}
/* 一句草稿。英文词中间空一格，句首大写；没把握的字记在 low 里。
   写错的中文字多半和前后凑不成词，所以落单的字要更有把握才算数。用 14 首有歌词的歌量过：
   只看把握，写错的字标得出四成；加上这一条标得出三分之二，标出来的约一半真是错的 */
const SURE = 0.4,
  SURE_ONE = 0.75;
function draftLine(W) {
  const low = {};
  let text = '';
  const c = W.some(w => !w.en) && SEG ? cutsOf(W.map(w => (w.en ? ' ' : w.w)).join('')) : null,
    one = k => c && !W[k].en && c.has(k) && (k + 1 === W.length || c.has(k + 1));
  W.forEach((w, k) => {
    text += (text && (w.en || W[k - 1].en) ? ' ' : '') + (!k && w.en ? w.w[0].toUpperCase() + w.w.slice(1) : w.w);
    if (w.p < (one(k) ? SURE_ONE : SURE)) low[k] = w.alt;
  });
  return { text, tr: '', t: W[0].t, wt: W.map(w => w.t), sec: 0, heard: true, low };
}
