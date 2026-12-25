/* 在歌词里查找，一次改掉所有同样的错字 */
let finding = false;
const findQ = () => (finding ? $('fdQ').value.trim().toLowerCase() : ''),
  hits = () => {
    const q = findQ();
    return q ? S.lines.flatMap((x, i) => ((x.text + '\n' + (x.tr || '')).toLowerCase().includes(q) ? [i] : [])) : [];
  };
function findForm() {
  const q = findQ(),
    H = new Set(hits());
  $('findF').hidden = !finding;
  press($('findBtn'), finding);
  $('list').classList.toggle('finding', !!q);
  for (const li of $('list').children) li.classList.toggle('hit', H.has(+li.dataset.i));
  $('fdN').textContent = !q ? '' : H.size ? `${H.size} 句` : '没有找到';
  $('fdGo').disabled = $('fdAll').disabled = !H.size;
}
function openFind(on = true) {
  if (on && !onEdit()) return;
  /* 歌词列表只在“歌词”那一栏里 */
  if (on) openSide('list');
  finding = on;
  findForm();
  if (on) {
    $('fdQ').focus();
    $('fdQ').select();
  }
}
function nextHit() {
  const H = hits();
  if (H.length) select(H.find(i => i > sel) ?? H[0]);
}
$('findBtn').onclick = () => openFind(!finding);
$('fdQ').oninput = findForm;
$('fdGo').onclick = nextHit;
$('fdAll').onclick = () => {
  flush();
  const a = $('fdQ').value.trim(),
    b = $('fdR').value.trim(),
    { n, left } = replaceAll(a, b);
  if (n) after();
  say((n ? `改好了 ${n} 处，时间没有动。` : '') + (left ? `有 ${left} 句整句都是它，没有清空，要删请单独删。` : ''));
  findForm();
};
for (const id of ['fdQ', 'fdR'])
  $(id).onkeydown = e => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape') {
      e.stopPropagation();
      openFind(false);
    } else if (e.key === 'Enter' && id === 'fdQ') {
      e.preventDefault();
      nextHit();
    }
  };
bus.on('edited state', () => finding && findForm());
bus.on('step side', () => finding && !sideOn('list') && openFind(false));
