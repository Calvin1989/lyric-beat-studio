/* 两次是不是同一段。空着是整首 */
const sameCut = (p, q) => (!p && !q) || (!!p && !!q && Math.abs(p.a - q.a) < 0.005 && Math.abs(p.b - q.b) < 0.005);
/* 只做一段时，从整首歌词里挑出这一段的。歌词自带时间的按时间挑，换成从这一段开头算起；
   没有时间的，听人选的从第几句到第几句。时间都没超过这一段的长度，说明本来就是这一段的，不用再挑 */
function partLines(L, cut, from = 0, to = L.length - 1) {
  if (!cut) return L;
  const { a, b } = cut,
    T = L.filter(x => x.t != null);
  if (!T.length) return L.slice(from, to + 1);
  if (lastOf(T).t < b - a) return L;
  const m = t => (t == null ? t : Math.max(0, t - a)),
    I = L.flatMap((x, i) => (x.t != null && x.t >= a - 0.3 && x.t < b - 0.3 ? [i] : []));
  return !I.length
    ? []
    : L.slice(I[0], lastOf(I) + 1).map(x => ({
        ...x,
        t: m(x.t),
        ...(x.wt ? { wt: x.wt.map(m) } : {}),
        ...(x.e != null ? { e: m(x.e) } : {})
      }));
}
