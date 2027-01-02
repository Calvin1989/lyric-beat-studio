/* 现在选中哪一句、哪个词，还有一起选中的那几句，以及试听。这里只管“选中”这件事，
   列表、时间轴、右边那一栏各自听 select、word、picks 消息，各自更新自己，互相不用知道对方存在 */
let selW = -1,
  held = ''; /* held：手上正拖着什么。time 时间轴，text 预览上的歌词 */
const setWord = k => (selW = k),
  setHeld = v => (held = v);
function pickWord(k) {
  setWord(k);
  bus.emit('word', k);
}
/* 一次选中好几句时，这里是它们的编号，包括 sel；只选一句时是空的。reach 是 Shift 选到的那一头 */
let also = new Set(),
  alsoN = 0,
  reach = -1;
const many = () => also.size > 1,
  picks = () => (many() ? [...also].sort((a, b) => a - b) : cur() ? [sel] : []);
function pickMany(I) {
  if (I.length < 2 && !also.size) return;
  also = new Set(I.length > 1 ? I : []);
  alsoN = S.lines.length;
  if (many()) setWord(-1);
  bus.emit('picks');
}
/* 按住 Shift 点：从现在这一句一直选到第 i 句；按住 Ctrl 点：加上这一句，或者去掉它 */
function pickMore(i, range) {
  if (sel < 0 || (i === sel && !many())) {
    select(i, false);
    return;
  }
  flush();
  if (range) {
    reach = i;
    const [a, b] = [Math.min(sel, i), Math.max(sel, i)];
    pickMany(Array.from({ length: b - a + 1 }, (_, k) => a + k));
    return;
  }
  const I = new Set(picks());
  if (!I.delete(i)) I.add(i);
  pickThese([...I]);
}
/* 正好选中这几句。现在这一句不在里面，就换成最前面的那句 */
function pickThese(I) {
  if (!I.includes(sel)) {
    setSel(Math.min(...I));
    bus.emit('select', sel, { moved: true, go: false });
  }
  pickMany(I);
}
/* 加了句、删了句，编号就对不上了 */
bus.on('edited', () => also.size && alsoN !== S.lines.length && pickMany([]));
function select(i, go = true) {
  if (i !== sel) flush();
  const moved = i !== sel,
    s = show.find(q => q.i === i);
  if (moved || go) selW = -1;
  if (moved) {
    if (go) melt(180);
  }
  setSel(i);
  reach = i;
  pickMany([]);
  clearTimeout(hearT);
  if (go && s) seek(s.t + 0.001);
  bus.emit('select', i, { moved, go });
}
const step = (d, range) => {
  if (!S.lines.length) return;
  const t = now(),
    to = i => clamp(i + d, 0, S.lines.length - 1);
  if (range && sel >= 0) {
    pickMore(to(many() ? reach : sel), true);
    return;
  }
  let i = sel;
  if (i < 0) for (const s of show) if (s.t <= t) i = s.i;
  select(to(i));
};
/* 上一个字、下一个字。到了这一句的头尾，接着去旁边那一句 */
function stepWord(d) {
  let s = show.find(q => q.i === sel),
    k = selW < 0 && d > 0 ? 0 : selW + d;
  if (!s) return;
  if (k < 0 || k >= s.W.length) {
    s = show[show.indexOf(s) + d];
    if (!s) return;
    select(s.i, false);
    k = d > 0 ? 0 : s.W.length - 1;
  }
  pickWord(k);
  seek(s.W[k].t + 0.001);
  bus.emit('see', s.W[k].t);
}
/* 选中了好几句时，挪时间是一起走的 */
const movers = () => (many() ? groupShot(picks()) : null);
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
/* 只听开头，看第一个字卡没卡准 */
function hearHead() {
  const s = show.find(q => q.i === sel);
  if (s) start(Math.max(0, s.t - 0.5), Math.min(s.end, s.t + 0.8), s.t + 0.001);
}
function previewLine(end) {
  hush();
  hearT = setTimeout(() => {
    if (!tap && !held && !busy && !working) hearLine(end);
  }, 420);
}
/* 换了画面，把这一句放给人看 */
const showOff = () => {
  const s = live_() || lineAt(now()) || show[0];
  if (s && !playing && !busy) start(Math.max(0, s.t - 0.25), Math.min(dur, s.end), s.t + 0.001);
};
