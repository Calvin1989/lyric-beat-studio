/* 选样子时，预览下面一排小卡片，一段一张，画的就是这段成片的样子。点哪张就改哪段 */
let cardT = 0,
  cardNo = 0;
const big_ = mk('canvas');
function secCards() {
  const box_ = $('secs'),
    ids = [...new Set(show.map(s => s.sec))];
  while (box_.children.length > ids.length) box_.lastChild.remove();
  ids.forEach((id, i) => {
    let b = box_.children[i];
    if (!b) {
      b = mk('button', 'seccard');
      b.append(mk('canvas'), mk('span'));
      b.onclick = () => {
        const q = show.find(s => s.sec === +b.dataset.sec);
        if (!q) return;
        stop();
        setScope('sec');
        select(q.i);
        reform();
      };
      box_.append(b);
    }
    b.dataset.sec = id;
    const L = show.filter(s => s.sec === id);
    b.classList.toggle('cho', !!L[0].cho);
    b.lastChild.textContent = `${i + 1} · ${fmt(L[0].t)}`;
  });
  markCard();
  clearTimeout(cardT);
  cardT = setTimeout(() => drawCards(++cardNo, 0), 260);
}
/* 趁空闲一张一张画。样子没变的卡片不重画，放歌时放慢，导出时不画 */
const cardKey = (s, v) =>
    JSON.stringify([
      S.theme,
      fontKey(),
      S.dim,
      S.boost,
      S.blend,
      S.voice,
      S.trOn,
      S.trS,
      S.moves,
      S.who,
      [S.mode, S.ink, S.spec, S.bar, S.deco, S.logo, !!MEDIA[S.logo.img]],
      v,
      S.lines[s.i],
      s.st,
      s.fxa,
      s.cho,
      !!MEDIA[S.lines[s.i].bg]
    ]),
  later = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 300 }) : fn => setTimeout(fn, 30);
function drawCards(no, i) {
  if (no !== cardNo || stepNo !== 3 || busy) return;
  const b = $('secs').children[i];
  if (!b) return;
  const L = show.filter(s => s.sec === +b.dataset.sec),
    s = L[L.length >> 1],
    v = S.ratio,
    c = b.firstChild,
    next = ms => (cardT = setTimeout(() => later(() => drawCards(no, i + 1)), ms));
  if (!s) return;
  const key = cardKey(s, v);
  if (b.dataset.k === key) {
    drawCards(no, i + 1);
    return;
  }
  sizeCanvas(v, big_);
  onCanvas(big_, () => frame(Math.max(s.t, Math.min(s.end - 0.16, lastOf(s.W).t + 1.3))));
  c.height = 136;
  c.width = Math.round((136 * big_.width) / big_.height);
  c.getContext('2d').drawImage(big_, 0, 0, c.width, c.height);
  c.classList.add('ok');
  b.dataset.k = key;
  next(playing ? 220 : 16);
}
function markCard() {
  if (!show.length) return;
  const x = S.lines[hereI()];
  for (const b of $('secs').children) {
    const on = x && +b.dataset.sec === x.sec;
    if (on && b.getAttribute('aria-pressed') !== 'true') {
      const B = $('secs'),
        l = b.offsetLeft - B.offsetLeft;
      if (l < B.scrollLeft || l + b.offsetWidth > B.scrollLeft + B.clientWidth) B.scrollTo({ left: l - 60, behavior: 'smooth' });
    }
    press(b, on);
  }
}
bus.on('step edited', () => {
  if (stepNo === 3) secCards();
});
bus.on('look', () => {
  if (stepNo === 3) secCards();
});
bus.on('select line aim', () => {
  if (stepNo === 3) markCard();
});
bus.on('fonts', () => {
  for (const b of $('secs').children) delete b.dataset.k;
  if (stepNo === 3) secCards();
});
