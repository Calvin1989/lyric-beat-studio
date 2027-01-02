/* 右边“这一句的画面”和“在哪儿唱”：贴哪张照片、字怎么放、这几句在什么地方。选了好几句就一起改。
   成片页上点了画面里的照片，也是用这一份来换，见 swapin.js */
let picK = 0 /* 现在换的是这一句的第几样 */,
  glyph = null; /* 正要换成图的是哪个字 { w 第几个词, at 第几个字母, n 几个, ch } */
const picLines = () => picks().map(i => S.lines[i]),
  /* 选中的这句在长卷的哪一站 */
  spotOf = (s = live_()) => s && world.st.find(q => q.L === s);
/* 给选中的句子换照片、换放法。v 空的就是回到自动 */
function setLook(k, v) {
  melt(180);
  for (const x of picLines())
    if (v) x[k] = v;
    else delete x[k];
  picDone();
}
/* 改完：记一步，把这一句放给人看。在成片页上换的，就停在原地看着它变 */
function picDone() {
  after();
  tidyMedia();
  if (picking) paint();
  else showOff();
}
/* 挑好了一张照片，或者不要照片。正在给字挑图的，就是换那个字 */
function setPic(v) {
  const x = cur();
  if (!x) return;
  if (!glyph && !picK) return setLook('icon', v);
  melt(180);
  if (!glyph) x.also = { ...x.also, [picK]: v };
  else if (v === 'none') {
    /* 是它自己换的，就让这一句不互动 */
    if (x.swap) delete x.swap;
    else x.act = 'none';
    glyph = null;
    picking = null;
  } else {
    x.swap = { ...glyph, id: v };
    if (x.act !== 'swap') delete x.act;
  }
  picDone();
}
fillSelect('shotS', FORMS, [['', '自动']]);
$('shotS').onchange = e => setLook('shot', e.target.value);
fillSelect('actS', Object.fromEntries(Object.entries(ACTS).map(([k, n]) => [k, { n }])), [['', '自动']]);
$('actS').onchange = e => setLook('act', e.target.value);
$('picMore').onclick = () => {
  const p = picNow();
  setPic(`c:${p.id}:${(p.n + 1) % CUTOUTS[p.id].length}`);
};
$('picAuto').onclick = () => {
  for (const x of picLines()) {
    for (const k of ['shot', 'act', 'also', 'swap']) delete x[k];
  }
  glyph = null;
  setLook('icon', '');
};
$('picNo').onclick = () => setPic('none');
$('picOwn').onclick = () => $('fPic').click();
onFiles('fPic', async ([f]) => {
  const [id] = await snipAll([f]);
  if (id) setPic(id);
});
/* 这一句能怎么互动。用不上的灰着，省得选了没反应 */
function actForm(x) {
  const s = spotOf();
  $('actL').hidden = S.mode !== 'word' || !s;
  if ($('actL').hidden) return;
  const can = actsFor(s);
  for (const o of $('actS').options) o.disabled = !!o.value && o.value !== 'none' && !can[o.value];
  $('actS').value = x.act || '';
  $('actS').options[0].textContent = x.act ? '自动' : `自动（${ACTS[actOf(s)?.kind || 'none']}）`;
}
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
        b.onclick = () => setPic('c:' + id);
        return b;
      })
    );
  for (const b of $('picG').children) b.hidden = !!q && !thingKeys[b.dataset.v].includes(q);
  $('picX').hidden = [...$('picG').children].some(b => !b.hidden);
}
$('picQ').oninput = picGrid;
onEnter('picQ', () => [...$('picG').children].find(b => !b.hidden)?.click());
function picShow(on) {
  $('picP').hidden = !on;
  press($('picGo'), on);
  if (on) picGrid();
  else glyph = null;
}
$('picGo').onclick = () => {
  const on = $('picP').hidden || !!glyph;
  glyph = null;
  picShow(on);
  picForm();
  if (on) $('picQ').focus();
};
/* 现在说的是哪张照片 { id, n }：顶替字的那张，或者这一句的第 picK 样 */
const picNow = () => {
  const s = spotOf(),
    a = glyph && s && actOf(s);
  if (!glyph) return s?.pics.find(p => p.slot === picK);
  return a?.kind === 'swap' && a.w === glyph.w && a.at === glyph.at ? a.p : null;
};
/* 这一句的字一个个摆出来，点哪个就换哪个。挨着的两个一样的字母算一个，look 点一下就是 oo */
function glyphForm(s) {
  $('swF').hidden = S.mode !== 'word' || !s || many();
  if ($('swF').hidden) return;
  const a = actOf(s),
    now_ = a?.kind === 'swap' ? a : null;
  $('swC').replaceChildren(
    ...s.L.W.map((w, i) => {
      const R = mk('span', i && w.sp ? 'gap' : '');
      [...w.w].forEach((ch, k, C) => {
        if (!/[\p{L}\p{N}]/u.test(ch) || (C[k - 1] === ch && !isC(ch))) return;
        const n = !isC(ch) && C[k + 1] === ch ? 2 : 1,
          b = mk('button', 'quiet', ch.repeat(n)),
          on = now_ && now_.w === i && now_.at === k;
        if (on) b.append(cutCell(hasCut(now_.p.id) ? `c:${now_.p.id}:${now_.p.n % CUTOUTS[now_.p.id].length}` : now_.p.id, 22));
        press(b, glyph ? glyph.w === i && glyph.at === k : !!on);
        b.onclick = () => {
          glyph = { w: i, at: k, n, ch: ch.repeat(n) };
          if (picking) {
            picking.slot = 'swap';
            pickingForm();
          }
          picShow(true);
          picForm();
          paint();
        };
        R.append(b);
      });
      return R;
    })
  );
}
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
  const main = picMark(live_(), false),
    p = picNow(),
    cut = p && hasCut(p.id),
    m = p && (cut ? { id: `c:${p.id}:${p.n % CUTOUTS[p.id].length}`, n: THING[p.id].n } : { id: p.id, n: '自己的照片' });
  $('v-pic').textContent = many() || !main ? '' : main.n;
  $('picC').replaceChildren(...(m ? [cutCell(m.id, 48)] : []));
  $('picW').textContent = m ? (c.real || glyph || picking ? m.n : `${m.n}。没唱到具体的东西，配一样合这种风格的`) : glyph ? '还没有换' : picK ? '去掉了' : '这一句没有照片';
  $('picMore').hidden = !cut || CUTOUTS[p.id].length < 2;
  $('picGo').hidden = !!picking;
  $('picT').hidden = !glyph;
  $('picT').textContent = glyph ? `挑一张图，当“${glyph.ch}”` : '';
  $('picAuto').hidden = !x.icon && !x.shot && !x.act && !x.also && !x.swap;
  $('picNo').hidden = glyph || picK ? !p : x.icon === 'none';
  $('picNo').textContent = glyph ? '还用原来的字' : picK ? '去掉这一样' : '这一句不要照片';
  glyphForm(c);
  /* 整首歌用逐词、字幕时，一句一句挑的放法用不上 */
  $('shotL').hidden = !!S.mode;
  actForm(x);
  $('shotS').value = x.shot || '';
  $('shotS').options[0].textContent = x.shot ? '自动' : `自动（${FORMS[c.form].n}）`;
}
bus.on('select', (i, { moved }) => {
  if (!moved || picking) return;
  picK = 0;
  picShow(!$('picP').hidden && !glyph);
});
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
