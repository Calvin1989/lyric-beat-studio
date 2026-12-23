/* 撤销、重做、自动保存。歌曲文件另存在 IndexedDB 里，下次打开可以直接接着做 */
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
const idb = (mode, fn) =>
  new Promise((ok, no) => {
    const r = indexedDB.open('lyric-studio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const q = fn(r.result.transaction('f', mode).objectStore('f'));
      q.onsuccess = () => ok(q.result);
      q.onerror = () => no(q.error);
    };
  });
/* 换了项目，之前的撤销记录就不能再用 */
function forgetSteps() {
  hist = [];
  hi = -1;
}
