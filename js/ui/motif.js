/* “装饰”里的“小图案”：用哪种画法，选中的这一句用哪个图案、怎么出现。选了好几句就一起改 */
const PIC_COL = { a: '#e4573f', b: '#ffd98a', c: '#3b2f63' },
  picLines = () => (many() ? picks() : [hereI()]).map(i => S.lines[i]).filter(Boolean);
for (const k of ['icons', 'moves'])
  $(k).onchange = e => {
    S[k] = e.target.checked;
    after();
  };
/* 小画布上画一个图案 */
function picTo(c, id, style) {
  const q = c.getContext('2d');
  q.clearRect(0, 0, c.width, c.height);
  if (id) q.drawImage(stampOf(id, PIC_COL, 144, 1, style), 0, 0, c.width, c.height);
}
/* 画法：每个按钮上就是那种样子 */
for (const [k, n] of Object.entries(PICS)) {
  const b = mk('button', 'pst'),
    c = blankPic(80);
  b.dataset.v = k;
  b.append(c, n);
  b.onclick = () => {
    S.pics = k;
    after();
    showOff();
  };
  $('picS').append(b);
}
/* 怎么出现：图案的几种，加上天气 */
const picPut = $('picPut');
{
  fillSelect('picPut', PUTS, [['', '自动']]);
  const o = mk('optgroup');
  o.label = '换成天气';
  o.append(...Object.entries(SKIES).map(([k, v]) => new Option(v.n, k)));
  picPut.append(o);
}
/* 给选中的句子换图案。v 是图案、emoji、自己的图片，空的就是回到自动 */
function setPic(v) {
  melt(180);
  for (const x of picLines()) {
    if (v) x.icon = v;
    else delete x.icon;
    if (!v || v === 'none') delete x.put;
  }
  after();
  tidyMedia();
  showOff();
}
picPut.onchange = () => {
  for (const x of picLines())
    if (picPut.value) x.put = picPut.value;
    else delete x.put;
  after();
  showOff();
};
$('picAuto').onclick = () => setPic('');
$('picNo').onclick = () => setPic('none');
$('picOwn').onclick = () => $('fPic').click();
onFiles('fPic', async ([f]) => {
  const id = await takeMedia(f);
  if (id) setPic(id);
});
/* 挑选：一格一个，按名字、相关的词都能搜到；填一个 emoji，库里有就用库里的，没有就用这个 emoji */
const plainEmoji = s => s.replace(/\ufe0f/g, ''),
  findKeys = Object.fromEntries(
    Object.entries(PICTURES).map(([id, [n, e]]) => [id, [n, plainEmoji(e), ...WORDS.filter(w => w[0] === id).map(w => w[3])].join(' ')])
  );
function picCell(id, n) {
  const b = mk('button', 'quiet'),
    c = blankPic(72);
  b.title = n;
  b.dataset.v = id;
  b.setAttribute('aria-label', n);
  b.append(c);
  b.onclick = () => setPic(id);
  picTo(c, id, 'color');
  return b;
}
function picGrid() {
  const q = $('picQ').value.trim();
  if (!$('picG').firstChild) $('picG').append(...Object.entries(PICTURES).map(([id, [n]]) => picCell(id, n)));
  for (const b of [...$('picG').children]) {
    if (!Object.hasOwn(PICTURES, b.dataset.v)) b.remove();
    else b.hidden = !!q && !findKeys[b.dataset.v].includes(plainEmoji(q));
  }
  const none = ![...$('picG').children].some(b => !b.hidden);
  if (none && isEmoji(q)) $('picG').prepend(picCell(q, `用 ${q}`));
  $('picX').hidden = !none || isEmoji(q);
}
$('picQ').oninput = picGrid;
onEnter('picQ', () => [...$('picG').children].find(b => !b.hidden)?.click());
$('picGo').onclick = () => {
  const on = $('picP').hidden;
  $('picP').hidden = !on;
  press($('picGo'), on);
  if (!on) return;
  picGrid();
  $('picQ').focus();
};
/* 一句排好的小图案 { id, n 叫什么, ok 自己的图片读进来了没有 }，没有就是空的。天气没有图，id 是空的 */
function picMark(s) {
  const m = s && s.m;
  if (!m) return null;
  if (SKIES[m.put]) return { id: '', n: SKIES[m.put].n };
  return { id: m.id, n: Object.hasOwn(PICTURES, m.id) ? PICTURES[m.id][0] : ownPic(m.id) ? '自己的图片' : 'emoji', ok: !!MEDIA[m.id] };
}
/* 去换第 i 句的图案 */
function openPic(i) {
  select(i, !playing);
  openSide('more');
  const d = $('picN').closest('details'),
    end = performance.now() + 400,
    /* 这一栏是慢慢展开的，展开的时候一直跟着 */
    follow = () => {
      d.scrollIntoView();
      if (performance.now() < end) requestAnimationFrame(follow);
    };
  d.open = true;
  follow();
}
function picForm() {
  if (!sideOn('more') || !show.length) return;
  const i = hereI(),
    x = S.lines[i],
    s = show.find(q => q.i === i),
    m = s && s.m,
    { id, n } = picMark(s) || { id: '', n: '没有图案' };
  if (!x) return;
  $('icons').checked = S.icons !== false;
  $('moves').checked = S.moves !== false;
  for (const b of $('picS').children) {
    press(b, b.dataset.v === S.pics);
    picTo(b.firstChild, 'cat', b.dataset.v);
  }
  $('picN').textContent = many() ? `选中的 ${picks().length} 句` : `第 ${i + 1} 句`;
  picTo($('picC'), id, S.pics);
  $('picW').textContent = n;
  $('picAuto').hidden = !x.icon && !x.put;
  $('picNo').hidden = !m;
  picPut.value = x.put || '';
  picPut.options[0].textContent = m && !x.put ? `自动（${(SKIES[m.put] || PUTS[m.put]).n}）` : '自动';
  $('picR').hidden = !rowsOn();
}
bus.on('step side edited select picks', picForm);
bus.on('line', () => playing && picForm());
