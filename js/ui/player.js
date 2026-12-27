/* 预览和播放条。播放条上能看到分段、副歌和没把握的句子，点哪里跳到哪里 */
cv.id = 'cv';
cv.width = 1920;
cv.height = 1080;
cv.setAttribute('aria-label', '视频预览');
$('stage').prepend(cv, ghost);
const sk = $('sk'),
  k2 = sk.getContext('2d');
let lastOn = -2,
  skDrag = null,
  clipOn = false; /* 播放条上要不要画出选好的那一段：导出页才有，做封面时不用 */
bus.on('kind', k => (clipOn = !!k && k !== 'cover'));
/* 停在一句上时，画出整句都出来的样子，不然只看到第一个词 */
function still(t) {
  const s = !playing && sel >= 0 && show.find(q => q.i === sel);
  return s && (held === 'text' || Math.abs(t - s.t) < 0.01) ? goodAt(s) : t;
}
bus.on('paint', () => {
  if (busy) return;
  const t = now();
  if (buf && onWork()) {
    syncMedia(lineAt(t) || show[0], t);
    frame(still(t));
  }
  $('clock').textContent = fmt(t) + '.' + pad(Math.floor((t % 1) * 100));
  $('durT').textContent = fmt(buf ? dur : 0);
  drawSeek(t);
  let i = -1;
  for (const x of show) if (x.t <= t && t < x.end) i = x.i;
  if (i !== lastOn) {
    lastOn = i;
    bus.emit('line', i);
  }
});
/* 跳到别处时，圆点滑过去；拖着它走、正常播放时紧跟，不拖泥带水 */
let knob = 0,
  headGo = null;
function headAt(t) {
  if (headGo) {
    const p = clamp((performance.now() - headGo.t0) / 220);
    knob = headGo.a + (t - headGo.a) * out(p);
    if (p >= 1) headGo = null;
    else if (!playing) requestAnimationFrame(() => drawSeek(now()));
  } else if (!calm.matches && !skDrag && Math.abs(t - knob) > Math.max(0.6, dur * 0.006)) {
    headGo = { a: knob, t0: performance.now() };
    if (!playing) requestAnimationFrame(() => drawSeek(now()));
  } else knob = t;
  return knob;
}
function drawSeek(t) {
  const d = devicePixelRatio || 1,
    w = sk.clientWidth,
    h = 34;
  if (!w || !buf) return;
  if (sk.width !== Math.round(w * d)) {
    sk.width = Math.round(w * d);
    sk.height = h * d;
  }
  k2.setTransform(d, 0, 0, d, 0, 0);
  k2.clearRect(0, 0, w, h);
  const X_ = q => (q / dur) * w,
    y = 14,
    b = 8;
  k2.fillStyle = skin.edge;
  k2.beginPath();
  k2.roundRect(0, y, w, b, 4);
  k2.fill();
  const secs = plan.secs || [];
  secs.forEach((s, i) => {
    const L = s.L;
    if (!L.length) return;
    const a = X_(L[0].s0),
      z = X_(L[0].s1),
      c = L[0].cho;
    k2.fillStyle = c ? skin.cho : i % 2 ? skin.secb : skin.seca;
    k2.fillRect(a, y, Math.max(1, z - a - 2), b);
    if (c && z - a > 30) {
      k2.fillStyle = skin.dim;
      k2.font = '11px system-ui,"Microsoft YaHei",sans-serif';
      k2.textBaseline = 'middle';
      k2.fillText('副歌', a, 6);
    }
  });
  const p = X_(headAt(t));
  k2.save();
  k2.beginPath();
  k2.roundRect(0, y, p, b, 4);
  k2.clip();
  k2.fillStyle = skin.act;
  k2.fillRect(0, y, p, b);
  k2.restore();
  if (page !== 'export')
    for (const s of show)
      if (bad.has(s.i)) {
        k2.fillStyle = '#e2660f';
        k2.beginPath();
        k2.arc(X_(s.t), y + b + 6, 3, 0, 7);
        k2.fill();
      }
  if (clipOn && S.clip) {
    const a = X_(S.clip.a),
      z = X_(S.clip.b);
    k2.fillStyle = skin.clip;
    k2.globalAlpha = 0.45;
    k2.fillRect(a, y - 3, z - a, b + 6);
    k2.globalAlpha = 1;
    for (const q of [a, z]) {
      k2.beginPath();
      k2.roundRect(q - 4, y - 8, 8, b + 16, 3);
      k2.fill();
    }
  }
  k2.beginPath();
  k2.arc(clamp(p, 8, w - 8), y + b / 2, 7, 0, 7);
  k2.fillStyle = '#fff';
  k2.fill();
  k2.strokeStyle = skin.act;
  k2.lineWidth = 2;
  k2.stroke();
}
const skT = e => clamp((e.clientX - sk.getBoundingClientRect().left) / sk.clientWidth) * dur;
sk.onpointerdown = e => {
  if (!buf || busy || tap || e.button) return;
  sk.setPointerCapture(e.pointerId);
  const t = skT(e),
    near_ = (10 / sk.clientWidth) * dur;
  if (clipOn && S.clip) {
    const c = S.clip,
      k = Math.abs(t - c.a) < near_ ? 'a' : Math.abs(t - c.b) < near_ ? 'b' : t > c.a && t < c.b ? 'm' : '';
    if (k) {
      skDrag = { k, t, a: c.a, b: c.b };
      return;
    }
  }
  skDrag = { k: 's' };
  seek(t);
};
sk.onpointermove = e => {
  if (!skDrag) return;
  const t = skT(e),
    D = skDrag;
  if (D.k === 's') {
    scrub(t);
    return;
  }
  const d = t - D.t,
    len = D.b - D.a;
  if (D.k === 'a') S.clip.a = clamp(D.a + d, 0, D.b - 3);
  else if (D.k === 'b') S.clip.b = clamp(D.b + d, D.a + 3, dur);
  else {
    S.clip.a = clamp(D.a + d, 0, dur - len);
    S.clip.b = S.clip.a + len;
  }
  D.moved = true;
  bus.emit('clip');
};
sk.onpointerup = sk.onpointercancel = e => {
  const D = skDrag;
  skDrag = null;
  if (!D) return;
  if (D.k !== 's') {
    if (D.moved) commit();
    else seek(skT(e));
    return;
  }
  if (!dropHead() && !playing && page !== 'export') {
    const x = lineAt(now());
    if (x) select(x.i, false);
  }
};
bus.on('play', () => {
  setIcon($('play'), playing ? 'pause' : 'play', playing ? '暂停' : '播放');
});
$('play').onclick = () => (playing ? (stop(), paint()) : start());
$('prevL').onclick = () => step(-1);
$('nextL').onclick = () => step(1);
bus.on('bad skin', paint);
$('rate').onchange = e => {
  const t = now(),
    was = playing;
  stop();
  setRate(+e.target.value);
  cue(t);
  if (was) start(t);
};
/* 音量。点喇叭是静音，再点回到原来的大小；下次打开还是这么响。只管自己听，不影响导出 */
const VOL = 'lyric-vol',
  volNow = () => +$('volume').value;
let loudWas = +mem(VOL) || 1;
$('volume').value = loudWas;
function volForm() {
  const t = volNow() ? '静音' : '打开声音';
  setIcon($('mute'), volNow() ? 'vol' : 'mute', t);
  $('mute').title = t;
}
function setVolume(v) {
  $('volume').value = v;
  if (v) mem(VOL, String((loudWas = v)));
  AC();
  vol.gain.value = v;
  volForm();
}
$('volume').oninput = () => setVolume(volNow());
$('mute').onclick = () => setVolume(volNow() ? 0 : loudWas);
bus.on('sound', () => (vol.gain.value = volNow()));
$('full').onclick = () => cv.requestFullscreen?.().catch(() => say('这个窗口不能全屏。'));
bus.on('refresh', () => {
  sizeCanvas(S.ratio);
  build();
  bus.emit('edited');
  refreshState();
});
/* 点画面播放、暂停 */
cv.onclick = e => {
  if (!onWork() || tap || busy) return;
  if (S.plain && onEdit() && !playing && !working && pen.box) {
    const r = cvRect(), b = pen.box,
      x = (e.offsetX + cv.offsetLeft - r.x) / r.k,
      y = (e.offsetY + cv.offsetTop - r.y) / r.k;
    if (x >= b.x && x <= b.x+b.w && y >= b.y && y <= b.y+b.h) return openFix(b.i);
  }
  $('play').click();
};
