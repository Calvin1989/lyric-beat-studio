/* 改歌词内容：拆开、合并、加、删、改字、分段。只改数据，改完由 ui 调 after() 统一刷新 */
const cur = () => S.lines[sel],
  live_ = () => show.find(q => q.i === sel);
const twins = () => {
  const x = cur(),
    k = x && keyOf(x.text);
  return x ? show.filter(q => q.i !== sel && keyOf(S.lines[q.i].text) === k && q.W.length === toks(x.text).length) : [];
};
/* 自己定的换行记在 br 里：{ 第几个词: 1 } 表示在这个词前面换行。text 里不放换行符，对时间、存字幕都不用管它。
   withBreaks 把它变成带换行的文字，改字和列表里看到的就是这个；takeBreaks 反过来，把改好的文字拆成两样 */
function withBreaks(x) {
  if (!x.br) return x.text;
  let p = 0,
    s = '';
  toks(x.text).forEach((w, k) => {
    s += (k && x.br[k] ? '\n' : x.text.slice(p, w.at)) + w.w;
    p = w.at + w.w.length;
  });
  return s + x.text.slice(p);
}
/* 两截文字接起来：中文直接接，英文中间空一格 */
const glue = (a, b) => a + (a && !(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af，。！？、：；”』」）]$/.test(a) && isC(b[0])) ? ' ' : '') + b;
function takeBreaks(v) {
  const br = {};
  let text = '';
  for (const s of v.split('\n').map(s => s.trim())) {
    if (!s) continue;
    if (text) br[toks(text).length] = 1;
    text = glue(text, s);
  }
  return { text, br };
}
/* 按词记的东西（重点词、换行）在第 k 个词那里分成两份 */
const cutAtWord = (m, k) => {
  const a = {},
    b = {};
  for (const q in m || {})
    if (+q < k) a[q] = m[q];
    else b[q - k] = m[q];
  return [a, b];
};
const joinWords = (a, b, n) => ({ ...a, ...Object.fromEntries(Object.entries(b || {}).map(([q, v]) => [+q + n, v])) });
/* 复制一句的样子（画面、花样、位置）给新的一句 */
const SEC_LOOK = [
    'pick',
    'bg',
    'bgs',
    'bgt',
    'bgy',
    'foc',
    'pan',
    'vin',
    'dim',
    'blur',
    'ink',
    'cho',
    'style',
    'fx',
    'cb',
    'mo',
    'lk',
    'ly'
  ] /* 这些是一整段共用的 */,
  styleOf = x => {
    const o = {};
    for (const k of ['sec', 'who', ...SEC_LOOK]) if (x[k] != null) o[k] = x[k];
    if (x.pos) o.pos = JSON.parse(JSON.stringify(x.pos));
    return o;
  };
function splitLine(k) {
  const s = live_(),
    t = now();
  if (k <= 0) k = s.W.findIndex(w => w.t > t + 0.01);
  if (k <= 0) return '先把播放头停在要拆开的两个词之间，或点选后半句的第一个词。';
  const x = cur(),
    T = toks(x.text),
    txt_ = a => a.map((w, i) => (i && w.sp ? ' ' : '') + w.w).join(''),
    y = {
      ...styleOf(x),
      text: txt_(T.slice(k)),
      tr: '',
      t: s.W[k].t - S.off,
      wt: s.W.slice(k).map(w => w.t - S.off),
      e: x.e,
      fix: true
    };
  delete x.pin;
  [x.em, y.em] = cutAtWord(x.em, k);
  [x.br, y.br] = cutAtWord(x.br, k);
  if (x.low) [x.low, y.low] = cutAtWord(x.low, k);
  delete y.br[0];
  x.text = txt_(T.slice(0, k));
  x.wt = s.W.slice(0, k).map(w => w.t - S.off);
  x.e = null;
  delete x.ai;
  mark(x);
  S.lines.splice(sel + 1, 0, y);
  build();
  bus.emit('settled');
}
function joinLine() {
  const x = cur(),
    y = S.lines[sel + 1],
    a = live_(),
    b = show.find(q => q.i === sel + 1);
  if (!y) return;
  const n = toks(x.text).length;
  delete x.pin;
  x.em = joinWords(x.em, y.em, n);
  x.br = joinWords(x.br, y.br, n);
  if (x.low || y.low) x.low = joinWords(x.low, y.low, n);
  if (a && b) {
    x.wt = [...a.W, ...b.W].map(w => w.t - S.off);
    x.e = y.e ?? null;
  } else x.wt = null;
  x.text = glue(x.text, y.text);
  x.tr = [x.tr, y.tr].filter(Boolean).join(' ');
  delete x.ai;
  mark(x);
  S.lines.splice(sel + 1, 1);
  if (!x.wt || x.wt.length !== toks(x.text).length) {
    x.wt = null;
    settle(false);
  }
  build();
  bus.emit('settled');
}
function addLine() {
  const s = live_(),
    nx = s && show[show.indexOf(s) + 1],
    lo = s ? lastOf(s.W).t + 0.3 : now(),
    hi_ = nx ? nx.t : dur;
  if (hi_ - lo < 0.5) return '这两句之间没有空位了，先把后面的句子往后移一点。';
  const x = {
    ...styleOf(cur()),
    text: '新的一句',
    tr: '',
    ai: '',
    fix: true,
    t: Math.min(lo + (hi_ - lo) * 0.3, lo + 1) - S.off
  };
  x.wt = toks(x.text).map((_, k, a) => x.t + k * Math.min(0.25, (hi_ - S.off - x.t - 0.1) / a.length));
  setSel(sel + 1);
  S.lines.splice(sel, 0, x);
}
function dropLines(I) {
  const on = new Set(I);
  S.lines = S.lines.filter((_, i) => !on.has(i));
  setSel(Math.min(I[0], S.lines.length - 1));
}
/* 把选中的几句标成副歌。副歌是按段算的，选中的只是一段里的几句时，先把它们单独分成一段 */
function choLines(I, v) {
  const on = new Set(I),
    was = S.lines.map(x => x.sec);
  let n = -1;
  S.lines.forEach((x, i) => {
    const cut = i > 0 && was[i] === was[i - 1];
    if (!cut || on.has(i) !== on.has(i - 1)) n++;
    x.sec = n;
    if (on.has(i)) {
      if (was.some((s, j) => s === was[i] && !on.has(j))) {
        delete x.pick;
        delete x.fx;
      }
      x.cho = v;
    }
  });
  build();
  bus.emit('settled');
}
/* 打字时以刚开始编辑的那一刻为准来保留时间，中途删改不会把时间越弄越乱 */
let editBase = null;
const thaw = () => (editBase = null);
function freeze() {
  const s = live_();
  editBase = s
    ? {
        i: sel,
        em: cur().em,
        pin: cur().pin,
        low: cur().low,
        T: s.W.map(w => ({ w: w.w })),
        W: s.W.map(w => w.t - S.off),
        cap: room(s).hi - S.off - 0.1
      }
    : null;
}
function setText(v, br) {
  const x = cur();
  if (!x || !v.trim()) return false;
  if (!editBase || editBase.i !== sel) freeze();
  x.br = br || moveEm(toks(x.text), x.br, toks(v));
  x.text = v;
  if (editBase) {
    const T = toks(v);
    x.em = moveEm(editBase.T, editBase.em, T);
    x.pin = moveEm(editBase.T, editBase.pin, T);
    /* 听写时没把握的字：改过的就不再标了 */
    if (editBase.low) {
      x.low = {};
      matchUp(
        editBase.T.map(w => w.w),
        T.map(w => w.w)
      ).forEach((k, j) => k in editBase.low && (x.low[j] = editBase.low[k]));
    }
    x.wt = retime(editBase.T, editBase.W, T, editBase.cap);
    x.t = x.wt[0];
  }
  for (const k of ['ai', 'seen', 'hear', 'wrote']) delete x[k];
  build();
  return true;
}
/* 把所有的 a 换成 b，译文里的也换，英文不分大小写。没改的词时间不变。
   返回 { n 改了几处, left 有几句整句都是 a，换完就空了，所以没动 } */
function replaceAll(a, b) {
  if (!a) return { n: 0, left: 0 };
  const re = new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
    was = sel;
  let n = 0,
    left = 0;
  S.lines.forEach((x, i) => {
    const c = (x.text.match(re) || []).length,
      v = x.text.replace(re, () => b).trim();
    if (c && !v) left++;
    else if (c && v !== x.text) {
      setSel(i);
      setText(v);
      thaw();
      n += c;
    }
    const t = (x.tr || '').replace(re, () => b).trim();
    if (x.tr && t !== x.tr) {
      n += x.tr.match(re).length;
      x.tr = t;
    }
  });
  setSel(was);
  if (n) {
    build();
    bus.emit('settled');
  }
  return { n, left };
}
/* 和第 i 句唱得差不多、字又不全一样的句子：听写时副歌唱几遍，常常每遍错的字都不同 */
function nearLines(i) {
  const words = x => toks(x.text).map(w => keyOf(w.w)),
    A = words(S.lines[i]);
  if (A.length < 4) return [];
  return S.lines.flatMap((x, j) => {
    const B = words(x),
      n = Math.max(A.length, B.length);
    if (j === i || Math.min(A.length, B.length) < n * 0.75 || A.join() === B.join()) return [];
    return matchUp(A, B).filter(k => k >= 0).length >= n * 0.6 ? [j] : [];
  });
}
/* 从选中的这句开始新的一段，或者并回上一段 */
function setBreak(on) {
  const old = cur().sec,
    p = S.lines[sel - 1],
    d = on ? 1 : p.sec - old;
  for (let i = sel; i < S.lines.length; i++) {
    const x = S.lines[i];
    if (x.sec === old) {
      if (on) {
        delete x.pick;
        delete x.fx;
      } else {
        for (const k of SEC_LOOK)
          if (p[k] != null) x[k] = p[k];
          else delete x[k];
      }
    }
    x.sec += d;
  }
  build();
  bus.emit('settled');
}
/* 把这句的节奏用到歌词相同的句子上 */
function copyRhythm() {
  const a = live_(),
    tw = twins();
  for (const q of tw) {
    const L = S.lines[q.i],
      r = room(q),
      span = lastOf(a.W).t - a.t,
      k = span > 0 ? Math.min(1, (r.hi - 0.12 - q.t) / span) : 1;
    L.t = q.t - S.off;
    L.wt = a.W.map(w => q.t + (w.t - a.t) * k - S.off);
    L.e = null;
    mark(L);
  }
  return tw.length;
}
/* 改完任何东西都走这里：重新排时间、通知界面、记一步撤销。merge 为真时和上一步算作一步 */
const after = merge => {
  build();
  bus.emit('edited');
  commit(merge);
};
