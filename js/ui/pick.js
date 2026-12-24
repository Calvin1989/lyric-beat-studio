/* 现在选中哪一句、哪个词，以及试听它。这里只管“选中”这件事，
   列表、时间轴、细调面板各自听 select、word 消息，各自更新自己，互相不用知道对方存在 */
let selW = -1,
  editing = -1,
  held = ''; /* held：手上正拖着什么。time 时间轴，text 预览上的歌词 */
const setWord = k => (selW = k),
  setEditing = i => (editing = i),
  setHeld = v => (held = v);
function pickWord(k) {
  setWord(k);
  bus.emit('word', k);
}
function select(i, go = true) {
  if (i !== sel) flush();
  const moved = i !== sel,
    s = show.find(q => q.i === i);
  if (moved || go) selW = -1;
  if (moved) {
    editing = -1;
    if (go) melt(180);
  }
  setSel(i);
  clearTimeout(hearT);
  if (go && s) seek(s.t + 0.001);
  bus.emit('select', i, { moved, go });
}
const step = d => {
  if (!S.lines.length) return;
  const t = now();
  let i = sel;
  if (i < 0) for (const s of show) if (s.t <= t) i = s.i;
  select(clamp(i + d, 0, S.lines.length - 1));
};
/* 试听一句。改完等手停下来再放，连续点几次不会反复打断 */
let hearT = 0;
const hush = () => clearTimeout(hearT);
function hearLine(end) {
  const s = show.find(q => q.i === sel);
  if (!s) return;
  if (end) {
    start(Math.max(0, s.end - 1.6), Math.min(dur, s.end + 0.5), Math.max(s.t, s.end - 0.6));
    return;
  }
  const w = selW > 0 ? s.W[selW].t : s.t;
  start(Math.max(0, w - 0.5), Math.min(dur, selW > 0 ? w + 1.2 : s.end + 0.1), w + 0.001);
}
function previewLine(end, force) {
  hush();
  if (S.preview === false && !force) return;
  hearT = setTimeout(() => {
    if (!tap && !held && !busy && !working) hearLine(end);
  }, 420);
}
