/* 以前的版本。撤销只管这次打开之后，关掉网页就没了；这里隔几分钟自动留一份，动大手术之前也留一份，第二天还找得回来。
   只记歌词、时间和样子，歌和照片不用再存一遍。每份：at 什么时候，why 为什么留，n 几句，j 当时的整个项目 */
const PAST_GAP = 6 * 60e3,
  PAST_MAX = 24;
let past = null; /* 还没从浏览器里读出来的时候是空的，这时不能往里存，不然会把以前的盖掉 */
function setPast(a) {
  past = Array.isArray(a) ? a.filter(p => p && typeof p.j === 'string') : [];
}
const savePast = () => keepFile('past', past);
function keepPast(why = '') {
  if (!past || S.demo || !S.lines.length) return;
  const j = JSON.stringify(S),
    l = lastOf(past);
  if (l && l.j === j) return;
  past.push({ at: Date.now(), why, n: S.lines.length, j });
  if (past.length > PAST_MAX) past.shift();
  savePast();
}
bus.on('history', () => past && (!past.length || Date.now() - lastOf(past).at > PAST_GAP) && keepPast());
/* 回到第 k 份。现在的先留下，这一步也能撤销。歌还是现在这首。
   那时候做的是歌里另一段，声音也得跟着换，这里不管，返回 'cut'，交给 flow/song.js 的 pastPart */
function usePast(k) {
  const p = past && past[k];
  if (!p || busy || tap || working) return false;
  if (JSON.stringify(JSON.parse(p.j).seg || null) !== JSON.stringify(S.seg)) return 'cut';
  flush();
  keepPast('退回之前');
  setState({ ...blank(), ...JSON.parse(p.j), file: S.file, film: S.film, plain: S.plain });
  setSel(-1);
  turnedBack();
  return true;
}
/* 换回去之后，各处跟着更新 */
function turnedBack() {
  bus.emit('tempo');
  refresh();
  commit();
  bus.emit('words');
  bus.emit('back');
}
