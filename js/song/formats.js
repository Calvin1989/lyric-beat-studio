/* 别处的逐字歌词，先换成带逐字时间的 LRC，再和平时一样读：网易云音乐的 YRC，Apple Music 的 TTML。
   别的文字原样返回 */
function asLrc(t) {
  if (/<tt[\s>]/.test(t)) return rowsToLrc(ttmlRows(t)) || t;
  if (/^\s*\[\d+,\d+\]\s*\(\d+,\d+/m.test(t)) return rowsToLrc(yrcRows(t)) || t;
  return t;
}
/* 每行 { t 开始, e 结束, P [[时间, 字]], tr 译文, cut 从这里开始新的一段 } */
function rowsToLrc(R) {
  const O = [];
  R.forEach((r, k) => {
    const text = r.P.map(p => p[1]).join('');
    if (!text.trim()) return;
    /* 上一句唱完到这一句中间空得久，或者换了一段，就写一个空行 */
    const p = R[k - 1];
    if (p && p.e != null && (r.cut || r.t - p.e > 5)) O.push(`[${stamp(Math.min(p.e, r.t))}]`);
    /* 一个词拆成几截唱的，只留第一截的时间 */
    let s = '',
      glue = false;
    for (const [at, w] of r.P) {
      const head = w.match(/^\s*/)[0];
      s += head;
      if (w.trim() && at != null && !(glue && !head && !isC(w[0]))) s += `<${stamp(at)}>`;
      s += w.slice(head.length);
      if (w.trim()) glue = !/\s$/.test(w) && !isC(w.trim().slice(-1));
      else glue = false;
    }
    O.push(`[${stamp(r.t)}]${s.trim()}`);
    if (r.tr) O.push(`[${stamp(r.t)}]${r.tr.trim()}`);
  });
  return O.join('\n');
}
/* [行开始,多长](字开始,多长,0)字(字开始,多长,0)字……，单位是毫秒。{ 开头的是作词作曲那些说明 */
function yrcRows(t) {
  const R = [];
  for (const q of t.split('\n')) {
    const m = q.match(/^\s*\[(\d+),(\d+)\](.*)$/);
    if (!m) continue;
    const P = [...m[3].matchAll(/\((\d+),\d+(?:,\d+)?\)((?:(?!\(\d+,\d+)[^])*)/g)].map(w => [w[1] / 1000, w[2]]);
    if (P.length) R.push({ t: m[1] / 1000, e: (+m[1] + +m[2]) / 1000, P });
  }
  return R.sort((a, b) => a.t - b.t);
}
/* TTML 是 XML：p 是一句，里面的 span 是一个词；译文、注音写在带 role 的 span 里，或者单独放在开头。
   背景和声（x-bg）和主唱叠在一起，不要 */
function ttmlRows(t) {
  const name = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' },
    plain = s =>
      s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (a, x, n, w) =>
        x ? String.fromCodePoint(parseInt(x, 16)) : n ? String.fromCodePoint(+n) : (name[w] ?? a)
      ),
    attr = (s, k) => (s.match(new RegExp(`(?:^|\\s)(?:[\\w-]+:)?${k}\\s*=\\s*["']([^"']*)["']`)) || [])[1],
    time = s => (s == null ? null : sec(s.replace(/s$/, ''))),
    R = [],
    more = {}; /* 单独放的译文，按每句的编号 */
  for (const m of t.matchAll(/<translation\b[^>]*>([^]*?)<\/translation>/g))
    for (const q of m[1].matchAll(/<text\b([^>]*)>([^]*?)<\/text>/g)) more[attr(q[1], 'for')] = plain(q[2].replace(/<[^>]*>/g, '')).trim();
  for (const [k, d] of t
    .split(/<div\b/)
    .slice(1)
    .entries())
    for (const [n, m] of [...d.matchAll(/<p\b([^>]*)>([^]*?)<\/p>/g)].entries()) {
      const r = {
          t: time(attr(m[1], 'begin')),
          e: time(attr(m[1], 'end')),
          P: [],
          tr: more[attr(m[1], 'key')] || '',
          cut: k > 0 && n === 0
        },
        open = [];
      for (const q of m[2].matchAll(/<(\/?)(\w[\w:]*)([^>]*?)(\/?)>|([^<]+)/g)) {
        if (q[5] != null) {
          const s = plain(q[5]),
            role = open.map(o => o.role).find(Boolean);
          if (role === 'x-translation') r.tr += s;
          else if (!role) r.P.push([s.trim() ? (lastOf(open)?.at ?? null) : null, s.replace(/\s+/g, ' ')]);
        } else if (q[1]) open.pop();
        else if (!q[4]) open.push({ role: attr(q[3], 'role'), at: time(attr(q[3], 'begin')) });
      }
      /* 排版用的换行会变成空格，两个汉字中间的不要 */
      r.P = r.P.filter(([, s], i, A) => s.trim() || !(A[i - 1] && A[i + 1] && isC(A[i - 1][1].slice(-1)) && isC(A[i + 1][1][0])));
      if (r.t == null) r.t = r.P.find(p => p[0] != null)?.[0] ?? null;
      if (r.t != null) R.push(r);
    }
  return R.sort((a, b) => a.t - b.t);
}
