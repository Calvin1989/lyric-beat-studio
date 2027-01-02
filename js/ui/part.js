/* “歌曲和歌词”那一页的“只做一段”：在整首歌的波形上选一段，之后听歌、对时间、导出都只算这一段。
   歌词自带时间的不用听，这里就不问了，只要其中一段的导出时再选。没有时间的，听的时候自己认是哪几句，也可以由人指定。
   新放进来的长歌先选好最响的半分钟，多半是副歌：听得快，也正好够发一条。歌词自带时间的不用听，就还是整首 */
let part = null /* { a, b } 选的是哪一段，空着就是整首 */,
  partOwn = true /* 做多长是人定的。新放进来的歌，人还没动过的时候是假，由这里看着歌词来定 */,
  partTime = false /* 贴的歌词自带时间 */,
  partAsk = false /* 听过一遍没认出是哪几句，只能由人选 */,
  partA = 0,
  partZ = -1 /* 没有时间的歌词，从第几句到第几句。-1 是还没选，听的时候自己认 */,
  partKey = '',
  partL = [],
  partDrag = null;
const songLen = () => (whole ? whole.duration : dur),
  partMin = 5,
  cp = $('partC'),
  k4 = cp.getContext('2d');
/* 每 0.1 秒有多响，画波形和找最响的一段都用它 */
const loudOf = new WeakMap();
function loud() {
  let P = loudOf.get(whole);
  if (P) return P;
  const x = whole.getChannelData(0),
    n = whole.sampleRate / 10;
  P = Array.from({ length: Math.ceil(songLen() * 10) }, (_, k) => {
    let s = 0,
      c = 0;
    for (let i = Math.floor(k * n), z = Math.min(x.length, i + n); i < z; i += 16, c++) s += x[i] * x[i];
    return Math.sqrt(s / Math.max(1, c));
  });
  loudOf.set(whole, P);
  return P;
}
/* 最响的那几十秒，多半就是副歌 */
function loudest(len) {
  const P = loud(),
    n = Math.min(P.length, Math.round(len * 10));
  let s = 0,
    best = 0,
    at = 0;
  for (let i = 0; i < P.length; i++) {
    s += P[i] - (i >= n ? P[i - n] : 0);
    if (i >= n - 1 && s > best) {
      best = s;
      at = i - n + 1;
    }
  }
  const a = at / 10;
  return { a, b: Math.min(songLen(), a + len) };
}
const sylOf = L => L.reduce((v, x) => v + toks(x.text).reduce((q, w) => q + syl(w.w), 0), 0),
  /* 歌词里写的时间是不是整首歌的 */
  partTimed = () => {
    const T = partL.filter(x => x.t != null);
    return !!part && T.length > 0 && lastOf(T).t >= part.b - part.a;
  },
  /* 歌词就是现在这一段的，没有动过：不用再挑 */
  partSame = () => !!S.seg && S.lines.length > 0 && $('lyr').value.trim() === lyricText().trim(),
  inPart = () => partL.flatMap((x, i) => (x.t != null && x.t >= part.a - 0.3 && x.t < part.b - 0.3 ? [i] : []));
/* 歌词换了：重新数一遍。一看就唱不完的，多半是整首的，要从里面挑 */
function partRead() {
  const t = $('lyr').value,
    k = t + '|' + zhAs;
  if (k === partKey) return;
  partKey = k;
  partL = t.trim() ? parse(t, zhAs) : [];
  partA = 0;
  partZ = partL.length - 1;
  if (part && !partSame() && !partTimed() && sylOf(partL) / (part.b - part.a) > (partOwn ? 3.2 : 2)) partA = partZ = -1;
}
/* 歌词比声音多，又没说是哪几句：能听懂的语言就听完自己认 */
const partHunt = () => !!part && !partSame() && !partTimed() && partA < 0 && partZ < 0 && !partAsk && canHear(partL);
/* 点“开始”时要的东西；还没选好返回字符串，说明差什么 */
function partNow() {
  if (!part) return { cut: null };
  if (partSame() || !partL.length) return { cut: { ...part } };
  if (partTimed()) return inPart().length ? { cut: { ...part } } : '这一段里没有歌词，换个地方试试。';
  if (partHunt()) return { cut: { ...part }, loose: true };
  if (partA < 0 || partZ < 0) return partA < 0 && partZ < 0 ? '歌词是整首的，选一下这一段从哪句唱到哪句。' : '再选一下另一头是哪句。';
  return { cut: { ...part }, from: partA, to: partZ };
}
function partOpts() {
  const own = partAsk || !canHear(partL),
    k = own + partKey;
  if ($('partI').dataset.k === k) return;
  for (const id of ['partI', 'partJ']) {
    $(id).dataset.k = k;
    $(id).replaceChildren(new Option(own ? '选一句' : '自动听出来', -1), ...partL.map((x, i) => new Option(`${i + 1}. ${x.text}`, i)));
    $(id).options[0].disabled = own;
  }
}
/* 看歌词带不带时间；人还没动过时，也由它定做多长 */
let partSeen = null;
function partAuto() {
  const t = $('lyr').value;
  if (partSeen === t) return;
  partSeen = t;
  partTime = !!t.trim() && parse(t, zhAs).some(x => x.t != null);
  if (partOwn) return;
  if (partTime || S.film || songLen() <= 75) part = null;
  else if (!part) quickPart(30);
}
function partForm() {
  const has = !!whole && songLen() > 45;
  $('partF').hidden = !has;
  if (!has) part = null;
  else partAuto();
  /* 自带时间的直接做整首，要哪一段导出时再选，不在两处问同一件事 */
  const later_ = !part && !S.seg && partTime;
  if (later_) $('partF').hidden = true;
  $('partB').hidden = !part;
  for (const b of $('partS').children) press(b, !!part === !!b.dataset.v);
  $('partN').hidden = !has || !!part;
  $('partN').textContent = later_ ? '歌词自带时间，直接做整首，不用等它听歌。只要副歌的话，导出时再选。' : '只发一小段时选“只做一段”，等得短，要核对的也少。';
  if (!part) return;
  partRead();
  const same = partSame(),
    timed = !same && partTimed();
  let i = partA,
    j = partZ;
  if (timed) {
    const I = inPart();
    [i, j] = I.length ? [I[0], lastOf(I)] : [-1, -1];
  }
  $('partW').hidden = same || partL.length < 2;
  if (!$('partW').hidden) {
    partOpts();
    $('partI').value = i;
    $('partJ').value = j;
    [...$('partJ').options].forEach((o, n) => (n && (o.disabled = i >= 0 && n - 1 < i)));
  }
  $('partT').textContent = `${listTime(part.a)} – ${listTime(part.b)}，共 ${Math.round(part.b - part.a)} 秒`;
  const P = partNow(),
    n = j - i + 1,
    fast = !timed && !same && i >= 0 && sylOf(partL.slice(i, j + 1)) / (part.b - part.a) > 6.5;
  $('partH').className = typeof P === 'string' || fast ? 'warn' : 'dim';
  $('partH').textContent =
    typeof P === 'string'
      ? P
      : same
        ? part.b - part.a > S.seg.b - S.seg.a + 0.5
          ? parse(S.full).some(x => x.t != null)
            ? '多出来的地方要是有歌词，会自动补上。'
            : '多出来的地方还没有歌词，要的话补在上面的歌词里。'
          : ''
        : fast
          ? `这一段 ${Math.round(part.b - part.a)} 秒，唱不完 ${n} 句，看看是不是选多了。`
          : timed
            ? `按歌词里的时间，这一段有 ${n} 句。`
            : partHunt()
              ? '歌词贴整首的就行，听完会认出这一段唱的是哪几句。'
              : partOwn
                ? ''
                : '先做最响的半分钟，多半是副歌。做好以后随时能做成整首。';
  drawPart();
}
function drawPart() {
  const d = devicePixelRatio || 1,
    w = cp.clientWidth,
    h = 64;
  if (!w || !part || !whole) return;
  if (cp.width !== Math.round(w * d)) {
    cp.width = Math.round(w * d);
    cp.height = h * d;
  }
  k4.setTransform(d, 0, 0, d, 0, 0);
  k4.clearRect(0, 0, w, h);
  const P = loud(),
    mx = P.mx || (P.mx = P.reduce((m, v) => Math.max(m, v), 0.01)),
    x_ = t => (t / songLen()) * w,
    [a, b] = [x_(part.a), x_(part.b)];
  k4.fillStyle = skin.panel;
  k4.beginPath();
  k4.roundRect(0, 0, w, h, 10);
  k4.fill();
  k4.fillStyle = skin.waveb;
  k4.fillRect(a, 0, b - a, h);
  for (let x = 1; x < w - 2; x += 3) {
    const i = Math.floor((x / w) * P.length),
      z = Math.max(i + 1, Math.floor(((x + 3) / w) * P.length));
    let m = 0;
    for (let q = i; q < z; q++) m = Math.max(m, P[q] || 0);
    const y = Math.max(2, (m / mx) * (h - 18));
    k4.fillStyle = x >= a && x <= b ? skin.wave : skin.edge;
    k4.fillRect(x, (h - y) / 2, 2, y);
  }
  k4.fillStyle = skin.hot;
  for (const q of [a, b]) {
    k4.beginPath();
    k4.roundRect(clamp(q - 4, 0, w - 8), 6, 8, h - 12, 4);
    k4.fill();
  }
  if (partSrc) {
    k4.fillStyle = skin.ink;
    k4.fillRect(x_(partSrc.at + ac.currentTime - partSrc.t0), 0, 2, h);
  }
}
/* 试听。这时候 buf 里可能只有一段，所以直接放完整的那份 */
let partSrc = null;
function partStop() {
  if (!partSrc) return;
  const s = partSrc.s;
  partSrc = null;
  s.onended = null;
  try {
    s.stop();
  } catch (e) {}
  partBtn();
  drawPart();
}
const partBtn = () => setIcon($('partP'), partSrc ? 'pause' : 'play', partSrc ? '停下' : '听这一段', false);
async function partHear(a, b) {
  partStop();
  const c = AC();
  if (c.state !== 'running') await c.resume();
  if (!whole || !part || partSrc) return;
  const s = c.createBufferSource();
  s.buffer = whole;
  s.connect(vol);
  s.start(0, a, b - a);
  partSrc = { s, at: a, t0: c.currentTime };
  s.onended = partStop;
  partBtn();
  const tick = () => {
    if (!partSrc || partSrc.s !== s) return;
    drawPart();
    requestAnimationFrame(tick);
  };
  tick();
}
$('partP').onclick = () => (partSrc ? partStop() : partHear(part.a, part.b));
const setPart = (a, b) => {
  const D = songLen();
  a = clamp(a, 0, D - partMin);
  part = { a, b: clamp(b, a + partMin, D) };
};
for (const b of $('partS').children)
  b.onclick = () => {
    partStop();
    partOwn = true;
    if (!b.dataset.v) {
      part = null;
      /* 当初贴的整首歌词还留着，歌词没改过就填回来 */
      if (S.seg && S.full && partSame()) $('lyr').value = S.full;
    } else if (!part) {
      if (S.seg && $('lyr').value.trim() === S.full.trim()) $('lyr').value = lyricText();
      if (S.seg) part = { ...S.seg };
      else quickPart(30);
    }
    partKey = '';
    songForm();
  };
/* 约多少秒：找最响的一段。歌词带时间的，从一句的开头起，在一句的结尾收；附近有唱了不止一遍的，从那里起，那是副歌 */
function quickPart(len) {
  const q = loudest(len);
  part = q;
  partKey = '';
  partRead();
  if (!partTimed()) return;
  const T = partL.filter(x => x.t != null),
    N = T.map(x => keyOf(x.text)),
    again = k => k >= 0 && N.indexOf(N[k]) !== N.lastIndexOf(N[k]),
    /* 从这一句起，能装下几句。太空的地方不要 */
    full = T.map(x => T.filter(y => y.t >= x.t && y.t < x.t + len).length),
    most = Math.max(...full),
    far = k => Math.abs(T[k].t - q.a) - (again(k) && !again(k - 1) ? 12 : 0) + (full[k] < most * 0.6 ? 1e3 : 0),
    i = T.reduce((m, _, k) => (far(k) < far(m) ? k : m), 0),
    j = T.findLastIndex((x, k) => k > i && x.t <= T[i].t + len);
  setPart(T[i].t - 0.6, j > i && T[j].t - T[i].t > len * 0.6 ? T[j].t - 0.2 : T[i].t - 0.6 + len);
}
for (const b of $('partL').children)
  b.onclick = () => {
    partStop();
    partOwn = true;
    quickPart(+b.dataset.v);
    songForm();
  };
/* 选了哪句到哪句。歌词带时间的，声音跟着挪过去 */
for (const id of ['partI', 'partJ'])
  $(id).onchange = () => {
    let i = +$('partI').value,
      j = +$('partJ').value;
    partOwn = true;
    /* 一头改回“自动听出来”，另一头也跟着 */
    if (+$(id).value < 0) i = j = -1;
    if (id === 'partI' && j >= 0 && j < i) j = i;
    if (partTimed()) {
      const x = partL[i],
        y = partL[Math.max(i, j)],
        n = partL.slice(Math.max(i, j) + 1).find(q => q.t != null);
      partStop();
      if (x && y && x.t != null && y.t != null) setPart(x.t - 0.6, n ? Math.min(n.t - 0.2, y.t + 12) : Math.min(songLen(), y.t + 8));
    } else [partA, partZ] = [i, j];
    songForm();
  };
const partT = e => clamp((e.clientX - cp.getBoundingClientRect().left) / cp.clientWidth) * songLen();
cp.onpointerdown = e => {
  if (!part || e.button) return;
  cp.setPointerCapture(e.pointerId);
  partStop();
  partOwn = true;
  const t = partT(e),
    r = (12 / cp.clientWidth) * songLen(),
    da = Math.abs(t - part.a),
    db = Math.abs(t - part.b),
    len = part.b - part.a;
  let k = Math.min(da, db) < r ? (da < db ? 'a' : 'b') : t > part.a && t < part.b ? 'm' : '';
  if (!k) {
    /* 点在外面：整段挪过来 */
    k = 'm';
    const a = clamp(t - len / 2, 0, songLen() - len);
    setPart(a, a + len);
  }
  partDrag = { k, t, ...part };
  partForm();
};
cp.onpointermove = e => {
  const D = partDrag,
    t = partT(e);
  if (!D) {
    if (!part) return;
    const r = (12 / cp.clientWidth) * songLen();
    cp.style.cursor =
      Math.min(Math.abs(t - part.a), Math.abs(t - part.b)) < r ? 'ew-resize' : t > part.a && t < part.b ? 'grab' : 'pointer';
    return;
  }
  const d = t - D.t;
  if (D.k === 'a') part = { a: clamp(D.a + d, 0, D.b - partMin), b: D.b };
  else if (D.k === 'b') part = { a: D.a, b: clamp(D.b + d, D.a + partMin, songLen()) };
  else {
    const a = clamp(D.a + d, 0, songLen() - (D.b - D.a));
    part = { a, b: a + D.b - D.a };
  }
  songForm();
};
/* 松手就放一小段：动了哪一头就听哪一头，知道有没有切断 */
cp.onpointerup = cp.onpointercancel = e => {
  const D = partDrag;
  partDrag = null;
  if (!D || !part) return;
  partKey = partA < 0 ? '' : partKey;
  songForm();
  if (e.type !== 'pointerup') return;
  if (D.k === 'b') partHear(Math.max(part.a, part.b - 2.5), part.b);
  else partHear(part.a, Math.min(part.b, part.a + 3));
};
cp.onkeydown = e => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!d || !part) return;
  e.preventDefault();
  partOwn = true;
  const len = part.b - part.a;
  if (e.shiftKey) setPart(part.a, part.b + d * 0.5);
  else {
    const a = clamp(part.a + d * 0.5, 0, songLen() - len);
    setPart(a, a + len);
  }
  songForm();
};
new ResizeObserver(drawPart).observe(cp);
/* 打开这一页时，接着上次选的那一段；离开就不放了。fresh_ 是刚放进来的一首新歌 */
function partOpen(fresh_) {
  part = S.seg ? { ...S.seg } : null;
  partKey = '';
  partOwn = !fresh_;
  partAsk = false;
  partSeen = null;
}
/* 听完没认出来：回到这一页，请人选 */
bus.on('lost', () => {
  unplaced();
  go('song');
  partAsk = true;
  partKey = '';
  songForm();
  $('partW').open = true;
  say('没认出这一段唱的是哪几句，选一下从哪句到哪句。', 1);
});
bus.on('step', p => p !== 'song' && partStop());
bus.on('skin', drawPart);
