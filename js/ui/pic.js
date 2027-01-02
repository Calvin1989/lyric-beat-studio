/* 右边“这一句的画面”和“在哪儿唱”：贴哪张照片、字怎么放、这几句在什么地方。选了好几句就一起改 */
const picLines = () => picks().map(i => S.lines[i]),
  /* 选中的这句在长卷的哪一站 */
  spotOf = (s = live_()) => s && world.st.find(q => q.L === s);
/* 给选中的句子换照片、换放法。v 空的就是回到自动 */
function setLook(k, v) {
  melt(180);
  for (const x of picLines())
    if (v) x[k] = v;
    else delete x[k];
  after();
  tidyMedia();
  showOff();
}
fillSelect('shotS', FORMS, [['', '自动']]);
$('shotS').onchange = e => setLook('shot', e.target.value);
$('picMore').onclick = () => {
  const p = spotOf().pics[0];
  setLook('icon', `c:${p.id}:${(p.n + 1) % CUTOUTS[p.id].length}`);
};
$('picAuto').onclick = () => {
  for (const x of picLines()) delete x.shot;
  setLook('icon', '');
};
$('picNo').onclick = () => setLook('icon', 'none');
$('picOwn').onclick = () => $('fPic').click();
onFiles('fPic', async ([f]) => {
  const [id] = await snipAll([f]);
  if (id) setLook('icon', id);
});
/* 挑照片：一格一样，按名字、相关的词都能搜到 */
const thingKeys = Object.fromEntries(THINGS.map(r => ['c:' + r[0], r[1] + ' ' + r[0] + ' ' + r[4]]));
function picGrid() {
  const q = $('picQ').value.trim().toLowerCase();
  if (!$('picG').firstChild)
    $('picG').append(
      ...THINGS.filter(r => hasCut(r[0])).map(([id, n]) => {
        const b = mk('button', 'quiet');
        b.title = n;
        b.dataset.v = 'c:' + id;
        b.setAttribute('aria-label', n);
        b.append(cutCell('c:' + id, 36));
        b.onclick = () => setLook('icon', 'c:' + id);
        return b;
      })
    );
  for (const b of $('picG').children) b.hidden = !!q && !thingKeys[b.dataset.v].includes(q);
  $('picX').hidden = [...$('picG').children].some(b => !b.hidden);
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
/* 这一句贴的是什么 { id, n 叫什么 }。real 只要唱到的，请来做伴的不算 */
function picMark(s, real = true) {
  const c = spotOf(s),
    p = c && (c.real || !real) && c.pics[0];
  if (!p) return null;
  return hasCut(p.id) ? { id: `c:${p.id}:${p.n % CUTOUTS[p.id].length}`, n: THING[p.id].n } : { id: p.id, n: '自己的照片' };
}
/* 去换第 i 句的照片 */
function openPic(i) {
  select(i, !playing);
  if (narrow.matches) openSide('line');
  const d = $('picD'),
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
  const x = cur(),
    c = spotOf();
  $('picD').hidden = !c;
  if (!c) return;
  const m = picMark(live_(), false),
    p = m && pickOf(m.id);
  $('v-pic').textContent = many() || !m ? '' : m.n;
  $('picC').replaceChildren(...(m ? [cutCell(m.id, 48)] : []));
  $('picW').textContent = !m ? '这一句没有照片' : c.real ? m.n : `${m.n}。没唱到具体的东西，配一样合这种风格的`;
  $('picMore').hidden = !p || CUTOUTS[p.id].length < 2;
  $('picAuto').hidden = !x.icon && !x.shot;
  $('picNo').hidden = x.icon === 'none';
  /* 整首歌用逐词、字幕时，一句一句挑的放法用不上 */
  $('shotL').hidden = !!S.mode;
  $('shotS').value = x.shot || '';
  $('shotS').options[0].textContent = x.shot ? '自动' : `自动（${FORMS[c.form].n}）`;
}
bus.on('step edited select picks', picForm);

/* 在哪儿唱。挨着的几句共用一个地方，改就一起改 */
const sceneOf = () => {
    const s = live_();
    return spotOf(s)?.sc || (s && world.sc.findLast(c => c.t <= s.t)) || world.sc[0];
  },
  /* 和选中的这句在同一幕的是哪几句 */
  sceneLines = () => {
    const c = sceneOf(),
      n = world.sc.indexOf(c),
      z = world.sc[n + 1];
    return show.filter(s => s.t >= c.t && (!z || s.t < z.t)).map(s => S.lines[s.i]);
  };
function setAt(v) {
  melt(180);
  for (const x of sceneLines())
    if (v) x.at = v;
    else delete x.at;
  after();
  tidyMedia();
  showOff();
}
for (const [i, id] of Object.keys(PLACE_PICS).entries()) {
  const b = mk('button', 'quiet');
  b.dataset.v = id;
  b.title = PLACES[id].n;
  b.style.backgroundPosition = `${((i % 7) / 6) * 100}% ${(Math.floor(i / 7) / (Math.ceil(Object.keys(PLACE_PICS).length / 7) - 1)) * 100}%`;
  b.append(mk('span', '', PLACES[id].n));
  b.onclick = () => setAt(id);
  $('atG').append(b);
}
$('atAuto').onclick = () => setAt('');
$('atOwn').onclick = () => $('fAt').click();
onFiles('fAt', async ([f]) => {
  const id = await takeMedia(f);
  if (id) setAt(id);
});
function atForm() {
  const c = onEdit() && live_() && !many() && world.kind === 'road' && sceneOf();
  $('atD').hidden = !c;
  if (!c) return;
  const L = sceneLines();
  $('v-at').textContent = placeInfo(c.pl).n;
  $('atN').textContent = L.length > 1 ? `这 ${L.length} 句在同一个地方，一起换。` : '只有这一句在这里。';
  $('atAuto').hidden = !L.some(x => x.at);
  for (const b of $('atG').children) press(b, b.dataset.v === c.pl);
}
bus.on('step edited select picks', atForm);
