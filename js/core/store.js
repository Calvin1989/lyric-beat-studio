/* 撤销、重做、自动保存。歌曲、照片这些文件由 keep.js 存 */
let hist = [],
  hi = -1;
const KEY = 'lyric-studio-v2';
/* merge：连续微调算作一步，按一次撤销就全部退回 */
function commit(merge) {
  const j = JSON.stringify(S);
  if (j === hist[hi]) return;
  hist.splice(hi + 1);
  if (merge === true && hi > 0) hist.pop();
  hist.push(j);
  if (hist.length > 80) hist.shift();
  hi = hist.length - 1;
  persist();
  bus.emit('history');
}
function travel(d) {
  if (busy || tap || working || hi + d < 0 || hi + d >= hist.length) return;
  hi += d;
  setState(JSON.parse(hist[hi]));
  if (sel >= S.lines.length) setSel(-1);
  bus.emit('tempo');
  refresh();
  persist();
  bus.emit('history');
}
function persist() {
  if (S.demo) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    bus.emit('saved', '已自动保存');
  } catch (e) {
    bus.emit('saved', '无法自动保存');
  }
}
/* 换了项目，之前的撤销记录就不能再用 */
function forgetSteps() {
  hist = [];
  hi = -1;
}
/* 现在的内容、能撤销回去的每一步、自动保存的那份，一共用到哪些照片和视频 */
function mediaInUse() {
  let k = '';
  try {
    k = localStorage.getItem(KEY) || '';
  } catch (e) {}
  const r = new Set();
  for (const t of [JSON.stringify(S.lines), k, ...hist]) for (const m of t.matchAll(/"(m\w{4,30})"/g)) r.add(m[1]);
  return r;
}
