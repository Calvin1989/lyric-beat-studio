/* 撤销、重做、自动保存。歌曲、照片这些文件由 keep.js 存 */
/* 单句试听的改动还没有确认，切换标签时也不要把预览写进工程。 */
let previewingLine = false;
const setLinePreview = on => (previewingLine = on);
let hist = [],
  hi = -1,
  taken = false; /* 别的窗口接着做了，这个窗口不能再存 */
const KEY = 'lyric-studio-v2',
  WHEN = 'lyric-when'; /* 手上这个项目最后改动的时间，首页按它排 */
/* merge：连续微调算作一步，按一次撤销就全部退回 */
function commit(merge) {
  const j = JSON.stringify(S);
  if (j === hist[hi]) return;
  hist.splice(hi + 1);
  if (merge === true && hi > 0) hist.pop();
  hist.push(j);
  if (hist.length > 80) hist.shift();
  /* 刚打开时记下的第一步不算改动 */
  if (!S.demo && (hi >= 0 || !mem(WHEN))) mem(WHEN, Date.now());
  hi = hist.length - 1;
  persist();
  bus.emit('history');
}
function travel(d) {
  flush();
  if (busy || tap || working || hi + d < 0 || hi + d >= hist.length) return;
  hi += d;
  /* 看的是成片还是编辑器，不算在撤销里 */
  setState({ ...JSON.parse(hist[hi]), plain: S.plain });
  if (sel >= S.lines.length) setSel(-1);
  bus.emit('tempo');
  refresh();
  persist();
  bus.emit('history');
}
/* 正在打字的时候：停一下就先存着，不算一步撤销。这样没点“改好了”就关掉网页，字也还在 */
let soonT = 0;
function saveSoon() {
  if (S.demo) return;
  bus.emit('saved', '正在保存……');
  clearTimeout(soonT);
  soonT = setTimeout(persist, 300);
}
function persist() {
  clearTimeout(soonT);
  if (S.demo || taken || previewingLine) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    bus.emit('saved', !unkept.size ? '已自动保存' : unkept.has('song') ? '歌词已保存，歌没存下' : '歌词已保存，照片没存下');
  } catch (e) {
    bus.emit('saved', '无法自动保存');
  }
}
/* 关网页之前，把还没记下来的都记下来。正在跟着点的时候时间是半截的，不能存 */
const saveNow = () => {
  if (previewingLine || tap || busy || S.demo || (!S.lines.length && !S.text)) return;
  flush();
  commit();
};
addEventListener('pagehide', saveNow);
/* 只是切去别的标签页，不打断正在打的字，存一下就好 */
document.addEventListener('visibilitychange', () => document.hidden && !tap && !busy && S.lines.length && persist());
/* 同一个浏览器开了两个窗口：那边一存，这边就停，不然后存的会盖掉先存的 */
addEventListener('storage', e => {
  if (e.key !== KEY || S.demo) return;
  taken = true;
  bus.emit('twice');
});
/* 还没点“更新歌词”的草稿：切到别的页、刷新网页都还在。跟着项目走，换项目、存成文件都带着 */
const DRAFT = 'lyric-draft';
function draftOf() {
  try {
    const d = JSON.parse(mem(DRAFT));
    return d && d.f === S.file && typeof d.t === 'string' ? d.t : '';
  } catch (e) {
    return '';
  }
}
const putDraft = t => mem(DRAFT, t ? JSON.stringify({ f: S.file, t }) : null);
/* 记在浏览器里的小事，比如打点的速度、上次做到哪。不给 v 是读，v 为 null 是删 */
const mem = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch (e) {}
  return null;
};
/* 换了项目，之前的撤销记录就不能再用 */
function forgetSteps() {
  hist = [];
  hi = -1;
}
/* 现在的内容、能撤销回去的每一步、自动保存的那份、以前的版本，一共用到哪些照片和视频 */
function mediaInUse() {
  let k = '';
  try {
    k = localStorage.getItem(KEY) || '';
  } catch (e) {}
  const r = new Set();
  for (const t of [JSON.stringify(S), k, ...hist, ...(past || []).map(p => p.j)]) for (const m of t.matchAll(/"(m\w{4,30})"/g)) r.add(m[1]);
  return r;
}
