/* 歌词列表里一句的菜单：在这句上点右键，或者点它右边的“⋯”。分段、标副歌、谁唱都在看歌词的地方改 */
let mlAt = -1;
const canMenu = () => onEdit() && !working && !busy && !tap;
function lineMenu(i, x, y) {
  if (!canMenu() || !S.lines[i]) return;
  /* 先选中，菜单说的就是这一句。不跳播放位置，正在放也不打断 */
  if (i !== sel) select(i, false);
  mlAt = i;
  const L = S.lines[i],
    first = i === 0 || L.sec !== S.lines[i - 1].sec,
    m = $('mLine');
  $('mlT').textContent = `第 ${i + 1} 句`;
  $('mlBrk').hidden = i === 0;
  $('mlBrk').textContent = first ? '和上一段并在一起' : '从这句开始新的一段';
  $('mlCho').textContent = L.cho ? '这一段不是副歌' : '这一段标成副歌';
  $('mlJoin').disabled = i >= S.lines.length - 1;
  $('mlWho').replaceChildren(
    ...[['不分', null], ...S.who.map((q, k) => [q.n, k])].map(([n, k]) => {
      const b = mk('button');
      if (k != null) {
        const d = mk('i');
        d.style.background = S.who[k].c;
        b.append(d);
      }
      b.append(n);
      press(b, (L.who ?? null) === k);
      b.onclick = () =>
        mlDo(q => {
          if (k == null) delete q.who;
          else q.who = k;
          after();
        });
      return b;
    })
  );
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
$('mlCho').onclick = () =>
  mlDo(x => {
    const v = !x.cho;
    for (const q of S.lines) if (q.sec === x.sec) q.cho = v;
    after();
  });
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
/* 点“⋯”只开菜单，不算点这一句 */
$('list').addEventListener(
  'click',
  e => {
    const b = e.target.closest('.lm');
    if (!b) return;
    e.stopImmediatePropagation();
    const r = b.getBoundingClientRect();
    lineMenu(+b.closest('li').dataset.i, r.left, r.bottom + 4);
  },
  true
);
