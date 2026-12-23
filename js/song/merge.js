/* 改了歌词再放进来时，和原来的一句一句对照：没改的句子连时间带样子原样留下，
   改了几个字的保住没改的词，新加的句子跟着旁边的样子走，时间等着重新听 */
function pairUp(A, B) {
  const n = A.length,
    m = B.length,
    a = A.map(x => keyOf(x.text)),
    b = B.map(x => keyOf(x.text)),
    M = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)),
    P = Array(m).fill(-1);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) M[i][j] = a[i] === b[j] ? M[i + 1][j + 1] + 1 : Math.max(M[i + 1][j], M[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;)
    if (a[i] === b[j]) P[j++] = i++;
    else M[i + 1][j] >= M[i][j + 1] ? i++ : j++;
  return P;
}
/* 两句有没有一半的词一样，有就当成同一句改了字 */
const alike = (x, y) => {
  const a = toks(x).map(w => keyOf(w.w)),
    b = new Set(toks(y).map(w => keyOf(w.w)));
  return a.filter(w => b.has(w)).length >= Math.min(a.length, b.size) * 0.5;
};
/* 返回 { lines, redo 要重新听的句子编号 }。差得太多就当成换了一首词，返回 null */
function mergeLines(A, B, keepBreaks) {
  if (!A.some(x => x.t != null) || A.length * B.length > 4e6) return null;
  const P = pairUp(A, B),
    hit = P.filter(i => i >= 0).length;
  if (hit < Math.max(1, Math.min(A.length, B.length) * 0.3)) return null;
  const edit = Array(B.length).fill(-1);
  for (let j = 0, last = -1; j < B.length; j++) {
    if (P[j] >= 0) {
      last = P[j];
      continue;
    }
    let e = j;
    while (e < B.length && P[e] < 0) e++;
    const stop_ = e < B.length ? P[e] : A.length;
    for (let i = last + 1, q = j; q < e; q++) {
      const k = A.slice(i, stop_).findIndex(x => x.t != null && alike(x.text, B[q].text));
      if (k < 0) continue;
      edit[q] = i + k;
      i += k + 1;
    }
    j = e - 1;
  }
  const from = j => (P[j] >= 0 ? P[j] : edit[j]),
    redo = new Set();
  let sec = 0;
  const lines = B.map((y, j) => {
    const i = from(j),
      p = j ? from(j - 1) : -1;
    if (j) {
      const was = i > 0 && p >= 0 && i === p + 1 && A[i].sec !== A[p].sec;
      if (y.sec !== B[j - 1].sec || (keepBreaks && was)) sec++;
    }
    const x = i >= 0 ? A[i] : null,
      who = y.who ?? (x && x.who);
    if (!x) {
      redo.add(j);
      return { ...y, sec, new_: 1 };
    }
    const o = { ...x, text: y.text, tr: y.tr || '', sec };
    if (who != null) o.who = who;
    const T0 = toks(x.text),
      T1 = toks(y.text);
    if (P[j] >= 0 && T0.length === T1.length) return o;
    redo.add(j);
    const nx = A[i + 1];
    delete o.pin;
    delete o.ai;
    o.em = moveEm(T0, x.em, T1);
    if (x.wt && x.wt.length === T0.length) {
      o.wt = retime(T0, x.wt, T1, (nx && nx.t != null ? nx.t : dur) - 0.1);
      o.t = o.wt[0];
    } else o.wt = null;
    o.fix = false;
    return o;
  });
  /* 新加的句子：样子跟着同一段里挨着的旧句子 */
  lines.forEach((x, j) => {
    if (!x.new_) return;
    delete x.new_;
    const near_ = [...lines.slice(0, j).reverse(), ...lines.slice(j + 1)].find(
      q => q.sec === x.sec && !redo.has(lines.indexOf(q))
    );
    if (near_) Object.assign(x, { ...styleOf(near_), sec: x.sec, ...(x.who != null ? { who: x.who } : {}) });
  });
  return { lines, redo };
}
/* 自动听不了的语言：新句子先放在前后两句中间，标成没听清，等着跟着点 */
function guessTimes(L, redo) {
  for (const j of redo) {
    const x = L[j];
    x.weak = true;
    if (x.t != null) continue;
    const p = L.slice(0, j).findLast(q => q.t != null),
      n = L.slice(j + 1).find(q => q.t != null),
      a = p ? (p.wt ? lastOf(p.wt) : p.t) + 0.3 : 0,
      b = n ? n.t : dur;
    x.t = a + Math.max(0, Math.min(0.4, (b - a) / 3));
  }
}
