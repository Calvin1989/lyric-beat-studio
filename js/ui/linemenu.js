/* 歌词列表里一句的菜单：在这句上点右键，或者点它右边的“⋯”。分段、标副歌、谁唱都在看歌词的地方改 */
let mlAt = -1;
const canMenu = () => onEdit() && !working && !busy && !tap;
function lineMenu(i, x, y) {
  if (!canMenu() || !S.lines[i]) return;
  /* 先选中，菜单说的就是这一句。不跳播放位置，正在放也不打断 */
  if (!also.has(i)) select(i, false);
  mlAt = sel;
  const L = S.lines[i],
    first = i === 0 || L.sec !== S.lines[i - 1].sec,
    m = $('mLine'),
    N = picks().length;
  $('mlT').textContent = N > 1 ? `选中的 ${N} 句` : `第 ${i + 1} 句`;
  for (const id of ['mlEdit', 'mlSec', 'mlJoin', 'mlAdd']) $(id).hidden = N > 1;
  $('mlBrk').hidden = N > 1 || i === 0;
  $('mlBrk').textContent = first ? '和上一段并在一起' : '从这句开始新的一段';
  $('mlCho').textContent = `${N > 1 ? '这几句' : '这一段'}${L.cho ? '不是' : '标成'}副歌`;
  $('mlDel').textContent = N > 1 ? `删除这 ${N} 句` : '删除这一句';
  $('mlJoin').disabled = i >= S.lines.length - 1;
  whoBtns($('mlWho'), L.who, '不分', k => mlDo(() => setWho(k)));
  opener = null;
  m.showPopover();
  const z = m.getBoundingClientRect();
  m.style.left = clamp(x, 8, innerWidth - z.width - 8) + 'px';
  m.style.top = clamp(y, 8, innerHeight - z.height - 8) + 'px';
}
function mlDo(fn) {
  $('mLine').hidePopover();
  if (!canMenu() || mlAt !== sel || !cur()) return;
  flush();
  fn(cur());
}
$('mlEdit').onclick = () => mlDo(() => editNow());
$('mlBrk').onclick = () =>
  mlDo(x => {
    setBreak(x.sec === S.lines[sel - 1].sec);
    after();
  });
$('mlCho').onclick = () => mlDo(x => setCho(!x.cho));
$('mlSec').onclick = () => mlDo(x => pickMany(S.lines.flatMap((q, i) => (q.sec === x.sec ? [i] : []))));
for (const [a, b] of [
  ['mlJoin', 'joinL'],
  ['mlAdd', 'addL'],
  ['mlDel', 'delL']
])
  $(a).onclick = () => mlDo(() => $(b).click());
$('list').addEventListener('contextmenu', e => {
  if (!canMenu() || e.target === edL) return;
  const li = e.target.closest('li') || $('list').children[sel];
  if (!li) return;
  e.preventDefault();
  /* 用键盘上的菜单键打开时没有鼠标位置，就贴着这一句 */
  const r = li.getBoundingClientRect(),
    key = !e.target.closest('li');
  lineMenu(+li.dataset.i, key ? r.left + 40 : e.clientX, key ? r.bottom : e.clientY);
});
/* 点“⋯”只开菜单、点小图案只去换图案，不算点这一句 */
$('list').addEventListener(
  'click',
  e => {
    const b = e.target.closest('.lm,.pm');
    if (!b) return;
    e.stopImmediatePropagation();
    if (b.matches('.pm')) {
      openPic(+b.closest('li').dataset.i);
      return;
    }
    const r = b.getBoundingClientRect();
    lineMenu(+b.closest('li').dataset.i, r.left, r.bottom + 4);
  },
  true
);
