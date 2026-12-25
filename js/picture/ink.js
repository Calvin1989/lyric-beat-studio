/* 字的颜色、描边、大小、字体。整首有一套，某一句也可以有自己的（x.ink）：c 字色，o 描边色，w 描边粗细，s 大小，b 底框颜色，d 底框多浓，f 英文字体，z 中文字体。
   画哪一句之前用 withInk 说一声，后面要字体、描边的地方就会先用这一句的，没定的才用整首的 */
let inked = null;
const PLATE_D = 0.5; /* 底框平时多浓 */
const inkFor = L => (L && S.lines[L.i] && S.lines[L.i].ink) || null;
function withInk(ink, fn) {
  const was = inked;
  inked = ink;
  try {
    return fn();
  } finally {
    inked = was;
  }
}
/* 字色。这一句自己定的最优先；分了是谁唱的，整首的颜色就让给唱的人 */
const inkOf = L => {
    const x = S.lines[L.i],
      own = inkFor(L);
    if (!x) return '';
    return own && own.c ? own.c + 'ff' : S.ink.c && (x.who == null || !S.who[x.who]) ? S.ink.c + 'ff' : '';
  },
  rimOf = () => {
    const o = inked?.o ?? S.ink.o;
    return o ? { c: o + 'ff', w: (inked?.w ?? S.ink.w) * 2 } : null;
  },
  /* 字下面垫的底框，没有就是空的。小样里不垫 */
  plateOf = L => {
    const c = S.lines[L.i] && (inked?.b ?? S.ink.b);
    return c ? { c: c + 'ff', d: inked?.d ?? S.ink.d ?? PLATE_D } : null;
  },
  /* 放大多少。小样里的字不跟着变；滚动和底部字幕的字号由 rows.js 自己算 */
  inkSize = L => inkFor(L)?.s ?? S.ink.s,
  sizeUp = L => (L && S.lines[L.i] && !S.mode ? inkSize(L) : 1);
/* 用第几款英文字体、中文字体。英文没定的话，用画面自己配的 k */
const fk = k => inked?.f ?? S.font ?? k,
  zhNo = () => inked?.z ?? S.zh ?? 0;
/* 整首歌里用到的每一款中文字体 */
const zhUsed = () => new Set([0, S.zh || 0, ...S.lines.map(x => x.ink?.z ?? 0)]);
/* 从别处来的（项目文件、存下的模板）只留认识的 */
function cleanInk(k) {
  const o = {},
    has = (q, ok) => k && k[q] != null && ok(k[q]) && (o[q] = k[q]),
    num = (a, b) => v => typeof v === 'number' && v >= a && v <= b,
    col = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v),
    idx = A => v => Number.isInteger(v) && !!A[v];
  has('c', col);
  has('o', v => v === '' || col(v));
  has('w', num(0.02, 0.16));
  has('s', num(0.5, 1.5));
  has('b', v => v === '' || col(v));
  has('d', num(0.1, 1));
  has('f', idx(F));
  has('z', idx(ZH));
  return Object.keys(o).length ? o : undefined;
}
