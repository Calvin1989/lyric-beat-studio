/* 时间轴：标尺，下面三行是歌词、画面、歌声。歌词块上半行拖整句，下半行一个字一格、拖哪个动哪个，拖两端改开始和结束。
   “画面”那一行在 shots.js */
const tl = $('tl'),
  box = $('tlbox'),
  c2 = tl.getContext('2d');
let pps = 60,
  drag = null,
  hotW = null /* 鼠标停在哪个字上 */,
  hotT = null /* 鼠标停着的那个字、那一头在第几秒 */,
  fitted = true;
const RU = 24,
  LY = 26,
  LH = 58,
  PY = 90,
  PH = 24,
  WY = 120;
/* 歌声那一行有多高，整个跟着多高。拖画面和时间轴中间的线来改，见 split.js */
let WH = 48,
  TH = 174;
function setTall(h) {
  WH = h;
  TH = WY + h + 6;
  $('time').style.setProperty('--wave-h', h + 'px');
  if (fineOn) drawTL();
}
/* 一句的方块分两行：上面是整句，下面一个字一格 */
const CY = LY + 29,
  CH = 25,
  FONT = 'system-ui,"PingFang SC","Microsoft YaHei",sans-serif';
const X = t => t * pps - box.scrollLeft,
  T = x => clamp((x + box.scrollLeft) / pps, 0, dur);
/* 不指定位置时以播放头为中心缩放，播放头不在画面里才用窗口中间 */
const anchor = () => {
  const x = X(now());
  return x >= 0 && x <= box.clientWidth ? x : box.clientWidth / 2;
};
function setZoom(v, cx = anchor()) {
  const min = box.clientWidth / dur,
    t = T(cx);
  pps = clamp(v, Math.max(1, min), 400);
  fitted = pps <= min * 1.001;
  $('tlpad').style.width = Math.max(box.clientWidth, dur * pps) + 'px';
  box.scrollLeft = t * pps - cx;
  $('zoom').value = (Math.log(pps / min) / Math.log(400 / min)) * 100 || 0;
  drawTL();
}
/* 点按钮缩放时滑过去，不是跳过去。拖动、滚轮会打断它 */
let sliding = () => {},
  slideEnd = 0;
function slideTo(v, x) {
  sliding();
  const p0 = pps,
    a = box.scrollLeft;
  v = clamp(v, Math.max(1, box.clientWidth / dur), 400);
  slideEnd = Date.now() + 320;
  sliding = tween(260, k => {
    const p = p0 * (v / p0) ** k;
    /* x 是结束时最左边对应的时间 */
    const t0 = a / p0,
      t = t0 + (x - t0) * (Math.abs(v / p0 - 1) < 0.001 ? k : (1 / p0 - 1 / p) / (1 / p0 - 1 / v));
    setZoom(p, 0);
    box.scrollLeft = t * p;
    drawTL();
  });
}
function zoomBy(k, cx = anchor()) {
  const v = clamp(pps * k, Math.max(1, box.clientWidth / dur), 400);
  slideTo(v, Math.max(0, T(cx) - cx / v));
}
/* 画哪一份波形：只听人声时画人声的，起音才看得清 */
const soloWave = new WeakMap();
function waveNow(b = solo) {
  let P = b ? soloWave.get(b) : peaks;
  if (!P) soloWave.set(b, (P = peaksOf(b.getChannelData(0), b.sampleRate, b.duration)));
  if (!P.mx) P.mx = P.reduce((m, v) => Math.max(m, v), 0.01);
  return P;
}
/* 从第 a 秒到第 b 秒最响有多响，0 到 1 */
function loudIn(P, a, b) {
  const i = Math.max(0, Math.floor(a * 100)),
    j = Math.max(i + 1, Math.floor(b * 100));
  let m = 0;
  for (let k = i; k < j; k += Math.max(1, (j - i) >> 4)) m = Math.max(m, P[k] || 0);
  return m / P.mx;
}
bus.on('solo', () => fineOn && drawTL());
/* 每个字够不够宽，能不能一个一个拖。只看字挨着字的那一段，句尾的留白不算 */
const roomy = s => ((lastOf(s.W).t - s.t) / Math.max(1, s.W.length - 1)) * pps > 20;
/* 一句里每个字的那一格摆在哪：画的和能拖的是同一份 */
function chipsOf(s) {
  if (!roomy(s)) return [];
  c2.font = `400 12px ${FONT}`;
  return s.W.map((q, k) => {
    const x = X(q.t) + (k ? 1 : 5),
      nx = X(s.W[k + 1] ? s.W[k + 1].t : s.end);
    return { k, x, z: Math.min(nx - x - 1, Math.max(26, c2.measureText(q.w).width + 14)) };
  }).filter(o => o.z >= 4);
}
/* 从歌词一直画到歌声的细虚线：看一眼就知道这个字落在哪个起音上 */
function plumb(t) {
  const x = Math.round(X(t)) + 0.5;
  c2.strokeStyle = skin.act;
  c2.lineWidth = 1;
  c2.setLineDash([4, 3]);
  c2.beginPath();
  c2.moveTo(x, LY);
  c2.lineTo(x, WY + WH);
  c2.stroke();
  c2.setLineDash([]);
}
/* 拖的时候，把现在的时间写在手边；吸到鼓点上，那一根线亮起来 */
function dragTip() {
  if (!drag || !drag.moved || drag.k === 'seek') return;
  if (drag.k === 'box') {
    const [a, b] = [X(drag.t), X(drag.t2)].sort((p, q) => p - q);
    c2.globalAlpha = 0.16;
    c2.fillStyle = skin.act;
    c2.fillRect(a, RU, b - a, TH - RU);
    c2.globalAlpha = 1;
    c2.strokeStyle = skin.act;
    c2.lineWidth = 1;
    c2.strokeRect(a + 0.5, RU + 0.5, b - a, TH - RU - 1);
    return;
  }
  const s = drag.k !== 'cut' && show.find(q => q.i === drag.i);
  if (!s && drag.k !== 'cut') return;
  const w = drag.k === 'word' ? s.W[drag.w] : null,
    at = !s ? shotCut.t : w ? w.t : drag.k === 'r' ? s.end : s.t,
    x = X(at),
    t = !s || w ? `${w ? w.w + '  ' : ''}${stamp(at)}` : `${stamp(at)}  长 ${(s.end - s.t).toFixed(2)} 秒`;
  if (drag.hit != null && Math.abs(drag.hit - at) < 0.006) {
    c2.fillStyle = skin.clip;
    c2.fillRect(x - 1, RU, 2, TH - RU);
  } else plumb(at);
  c2.font = '12px system-ui,"Microsoft YaHei",sans-serif';
  const z = c2.measureText(t).width + 16,
    a = clamp(x - z / 2, 2, Math.max(2, box.clientWidth - z - 2));
  c2.fillStyle = skin.tip;
  c2.beginPath();
  c2.roundRect(a, 1, z, 21, 5);
  c2.fill();
  c2.fillStyle = skin.tipt;
  c2.textAlign = 'left';
  c2.fillText(t, a + 8, 12);
}
function drawTL() {
  const d = devicePixelRatio || 1,
    w = box.clientWidth;
  if (!w) return;
  if (tl.width !== Math.round(w * d) || tl.height !== Math.round(TH * d)) {
    tl.width = Math.round(w * d);
    tl.height = Math.round(TH * d);
    tl.style.width = w + 'px';
    tl.style.height = TH + 'px';
  }
  c2.setTransform(d, 0, 0, d, 0, 0);
  c2.fillStyle = skin.panel;
  c2.fillRect(0, 0, w, TH);
  if (!buf) return;
  const a = T(0),
    b = T(w),
    t = now(),
    font = (px, k = 400) => (c2.font = `${k} ${px}px ${FONT}`),
    box_ = (x, y, z, h, q) => {
      c2.beginPath();
      c2.roundRect(x, y, z, h, q);
    };
  c2.textBaseline = 'middle';
  c2.textAlign = 'left';
  font(11);
  const st = [0.5, 1, 2, 5, 10, 15, 30, 60].find(s => s * pps > 64) || 60;
  for (let q = Math.floor(a / st) * st; q <= b; q += st) {
    const x = X(q);
    c2.fillStyle = skin.line;
    c2.fillRect(x, 0, 1, RU - 4);
    c2.fillStyle = skin.dim;
    c2.fillText(st < 1 ? fmt(q) + (q % 1 ? '.5' : '') : fmt(q), x + 5, 9);
  }
  /* 波形：放过的深，没放的浅 */
  c2.fillStyle = skin.waveb;
  c2.fillRect(X(0), WY, dur * pps, WH);
  if (pps > 14) {
    c2.fillStyle = skin.beat;
    /* 开着吸附时，画的就是会吸上去的那些鼓点；平时画拍子，每四拍的第一拍粗一点 */
    const hits = (S.snap || (drag && drag.k === 'cut')) && pps > 40;
    for (const [k, q] of (hits ? onsets : beats).entries()) {
      if (q < a || q > b) continue;
      const one = !hits && barAt(k) === 0;
      c2.fillStyle = one ? skin.wave2 : skin.beat;
      c2.fillRect(X(q), WY, one ? 2 : 1, WH);
    }
  }
  const pk = waveNow(),
    ink = solo ? [skin.act, skin.ly] : [skin.wave, skin.wave2];
  for (let x = 0; x < w; x += 3) {
    if (x + box.scrollLeft > dur * pps) break;
    const h = loudIn(pk, T(x), T(x + 3)) * (WH - 10) + 1;
    c2.fillStyle = ink[X(t) > x ? 0 : 1];
    c2.fillRect(x, WY + WH / 2 - h / 2, 2, h);
  }
  for (const s of show) {
    if (s.end < a || s.t > b) continue;
    const x = X(s.t),
      z = Math.max(3, X(s.end) - x - 1.5),
      on = s.i === sel,
      too = also.has(s.i),
      cur = t >= s.t && t < s.end,
      L = S.lines[s.i],
      C = z > 22 ? chipsOf(s) : [],
      split = C.length > 0;
    c2.fillStyle = skin.ly;
    box_(x, LY, z, LH, 6);
    c2.fill();
    if (z > 22) {
      c2.save();
      c2.beginPath();
      c2.rect(x, LY, z - (bad.has(s.i) ? 18 : 5), LH);
      c2.clip();
      const p = Math.max(x, 0) + 9;
      c2.fillStyle = skin.lyt;
      font(12, on ? 600 : 400);
      c2.fillText(split && L.tr ? L.text + '　' + L.tr : L.text, p, split ? LY + 15 : LY + (L.tr ? LH / 2 - 9 : LH / 2));
      if (L.tr && !split) {
        font(12);
        c2.globalAlpha = 0.75;
        c2.fillText(L.tr, p, LY + LH / 2 + 10);
        c2.globalAlpha = 1;
      }
      font(12);
      for (const { k, x: xx, z: zz } of C) {
        const q = s.W[k],
          lit = (on && k === selW) || (cur && t >= q.t);
        c2.fillStyle = lit ? skin.hot : skin.lyw;
        box_(xx, CY, zz, CH, 4);
        c2.fill();
        if (hotW && hotW.i === s.i && hotW.k === k) {
          c2.strokeStyle = skin.act;
          c2.lineWidth = 1.5;
          c2.stroke();
        }
        c2.save();
        c2.clip();
        c2.fillStyle = lit ? skin.on : skin.ink;
        c2.fillText(q.w, xx + Math.max(3, (zz - c2.measureText(q.w).width) / 2), CY + CH / 2 + 0.5);
        c2.restore();
      }
      c2.restore();
    }
    if (L.who != null && S.who[L.who]) {
      c2.fillStyle = S.who[L.who].c;
      c2.fillRect(x + 6, LY, Math.max(2, z - 12), 3);
    }
    if (on || too) {
      c2.strokeStyle = skin.act;
      c2.lineWidth = 2;
      box_(x + 1, LY + 1, Math.max(1, z - 2), LH - 2, 5);
      c2.stroke();
      /* 两头的把手 */
      if (z > 26 && !too) {
        c2.fillStyle = skin.act;
        for (const q of [x, x + z - 5]) c2.fillRect(q, LY + LH / 2 - 9, 5, 18);
      }
    }
    if (L.fix && !on && !too && z > 12) {
      c2.fillStyle = skin.ok;
      c2.fillRect(x + 6, LY + LH - 3, Math.min(18, z - 12), 2.5);
    }
    if (bad.has(s.i)) {
      c2.fillStyle = '#e2660f';
      c2.beginPath();
      c2.arc(x + z - 10, LY + 10, 3.5, 0, 7);
      c2.fill();
    }
  }
  font(12);
  drawShots(a, b);
  if (hotT != null && !drag) plumb(hotT);
  const px = X(t);
  c2.fillStyle = skin.ink;
  c2.fillRect(px - 0.75, 0, 1.5, TH - 6);
  box_(px - 5.5, 0, 11, 14, [3, 3, 6, 6]);
  c2.fill();
  dragTip();
}
/* 把第 t 秒挪进窗口里看 */
function lookAt(t, k = 0) {
  sliding();
  box.scrollLeft = Math.max(0, t * pps - box.clientWidth * k);
  drawTL();
}
/* 刚打开时的大小：一屏大约 18 秒，每个字都有自己的一格。看全曲有上面那条总览 */
function homeZoom() {
  const w = box.clientWidth,
    s = show.find(q => q.i === sel) || show[0];
  if (!w) return;
  setZoom(Math.max(w / 18, 40), 0);
  box.scrollLeft = Math.max(0, (now() > 0.05 || !s ? now() : s.t) * pps - w * 0.2);
  drawTL();
}
/* 放歌时画面跟着播放头走。自己翻到别处去看了就停下，点“跟随”才回来，不会看到一半突然跳走。下次点播放又会跟上 */
let follows = true;
function setFollow(on) {
  follows = on;
  press($('followBtn'), on);
  if (on) follow(true);
}
const lookAway = () => playing && follows && setFollow(false);
function follow(now_) {
  if (!playing && !now_) return;
  if (drag || !follows || Date.now() < slideEnd) return;
  const x = X(now()),
    w = box.clientWidth;
  if (x < 0 || x > w * 0.85) slideTo(pps, Math.max(0, now() - (w * 0.15) / pps));
}
$('followBtn').onclick = () => setFollow(!follows);
$('play').addEventListener('click', () => setFollow(true));
function hitTL(x, y) {
  if (y >= PY && y < PY + PH) {
    const h = hitShot(x);
    if (h) return h;
  }
  if (y < LY || y > LY + LH) return { k: 'seek' };
  const e = 7,
    on = show.find(s => s.i === sel);
  for (const s of on ? [on, ...show] : show) {
    const a = X(s.t),
      b = X(s.end);
    if (x < a - (s === on ? e : 0) || x > b + (s === on ? e : 0)) continue;
    const q = Math.min(9, (b - a) / 4),
      c = y >= CY - 2 && chipsOf(s).find(o => x >= o.x && x < o.x + o.z);
    if (c) return { k: 'word', s, w: c.k };
    return { k: x < a + q ? 'l' : x > b - q ? 'r' : 'move', s };
  }
  return { k: 'seek' };
}
const xy = e => {
  const r = tl.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
tl.onpointerdown = e => {
  if (!buf || busy || tap || working || e.button) return;
  sliding();
  const [x, y] = xy(e),
    h = hitTL(x, y);
  tl.setPointerCapture(e.pointerId);
  /* 从歌词那一行的空白处拖，或者按住 Shift 在哪里拖，都是框选。手指拖还是挪播放头 */
  if (e.pointerType !== 'touch' && h.k !== 'cut' && (e.shiftKey || (h.k === 'seek' && y >= LY && y <= LY + LH))) {
    flush();
    drag = { k: 'box', x, t: T(x), t2: T(x), h, shift: e.shiftKey, moved: false };
    return;
  }
  if (h.k === 'seek') {
    drag = { k: 'seek' };
    setHeld('time');
    seek(T(x));
    return;
  }
  if (h.k === 'cut') {
    drag = grabCut(h);
    setHeld('time');
    drawTL();
    return;
  }
  /* 点画面那一行：打开背景那一栏，改的就是这一段 */
  if (h.k === 'pic') {
    select(h.s.i, !playing);
    setReach('look', 'sec');
    openSide(mediaOf(h.s) ? 'photo' : 'bg');
    return;
  }
  openRight('line');
  if (e.ctrlKey || e.metaKey) {
    pickMore(h.s.i, false);
    return;
  }
  const was = sel === h.s.i,
    /* 选中了好几句，按住其中一句拖，就是一起拖 */
    all = many() && also.has(h.s.i);
  if (!all) select(h.s.i, false);
  setHeld('time');
  drag = { k: all ? 'move' : h.k, w: h.w, i: h.s.i, x, B: shot(h.s.i), G: movers(), moved: false, was, all };
  if (drag.k === 'word' && was) pickWord(drag.w);
  else if (selW >= 0) pickWord(-1);
};
tl.onpointermove = e => {
  const [x, y] = xy(e);
  if (!drag) {
    const h = buf && hitTL(x, y),
      w = h && h.k === 'word' ? { i: h.s.i, k: h.w } : null,
      t = !h || !h.s || h.k === 'pic' ? null : w ? h.s.W[w.k].t : h.k === 'r' ? h.s.end : h.k === 'cut' ? h.t : h.s.t;
    if (t !== hotT || (w && w.i + '.' + w.k) !== (hotW && hotW.i + '.' + hotW.k)) {
      hotW = w;
      hotT = t;
      drawTL();
    }
    tl.style.cursor = { l: 'ew-resize', r: 'ew-resize', cut: 'ew-resize', word: 'grab', move: 'grab' }[h && h.k] || 'pointer';
    return;
  }
  if (drag.k === 'seek') {
    scrub(T(x));
    return;
  }
  if (drag.k === 'box') {
    if (!drag.moved && Math.abs(x - drag.x) < 4) return;
    drag.moved = true;
    /* 拖到两边，跟着往那边走 */
    const w = box.clientWidth,
      over = x < 0 ? x : x > w ? x - w : 0;
    if (over) {
      lookAway();
      box.scrollLeft += clamp(over, -40, 40);
    }
    drag.t2 = T(x);
    const [a, b] = [drag.t, drag.t2].sort((p, q) => p - q),
      I = show.filter(s => s.end > a && s.t < b).map(s => s.i);
    if (I.length) pickThese(I);
    drawTL();
    return;
  }
  if (drag.k === 'cut') {
    drag.moved = true;
    dragCut(drag, T(x), e.altKey);
    return;
  }
  if (!drag.moved && Math.abs(x - drag.x) < 3) return;
  if (drag.k === 'word') setWord(drag.w);
  /* 点一下接着放，真的拖起来才停声 */
  if (playing) stop();
  drag.moved = true;
  drag.alt = e.altKey;
  const d = (x - drag.x) / pps,
    B = drag.B,
    sn = t => {
      const q = S.snap && !e.altKey ? near(onsets, t, 5 / pps) : t;
      drag.hit = q === t ? null : q;
      return q;
    };
  drag.hit = null;
  if (drag.k === 'move') drag.G ? groupTo(drag.G, sn(B.s.t + d) - B.s.t) : moveTo(B, sn(B.s.t + d) - B.s.t);
  else if (drag.k === 'r') endTo(B, B.s.end + d);
  else if (drag.k === 'l') startTo(B, sn(B.s.t + d));
  else wordTo(B, drag.w, sn(B.s.W[drag.w] + d));
  build();
  paint();
  bus.emit('word');
};
tl.onpointerup = tl.onpointercancel = () => {
  const g_ = drag;
  drag = null;
  setHeld('');
  if (!g_) return;
  if (g_.k === 'seek') {
    dropHead();
    return;
  }
  if (g_.k === 'box') {
    if (g_.moved) openRight('line');
    /* 没拖动就是点了一下：按着 Shift 点一句，从选中的一直选到它；点空白是挪播放头 */
    else if (g_.shift && g_.h.s && g_.h.k !== 'pic') pickMore(g_.h.s.i, true);
    else seek(g_.t);
    drawTL();
    return;
  }
  if (g_.k === 'cut') {
    if (g_.moved) after();
    else seek(shotCut.t + 0.001);
    return;
  }
  if (g_.moved) {
    bus.emit('times');
    commit();
    const s1 = show.find(q => q.i === g_.i),
      d = s1 ? s1.t - g_.B.s.t : 0;
    if (g_.k === 'word') pinWord(g_.i, g_.w);
    if (g_.k === 'word' || g_.G || g_.alt) previewLine(g_.k === 'r');
    else
      settleDrag(g_.i, g_.k, d).then(ok => {
        if (ok) bus.emit('note', '中间的词已经重新听过，贴回人声了。');
        previewLine(g_.k === 'r');
      });
  } else {
    const s = show.find(q => q.i === g_.i);
    if (g_.all) select(g_.i, false);
    if (g_.k === 'word' && g_.was) seek(s.W[g_.w].t);
    else seek(s.t + 0.001);
    if (!g_.was && !fitted) zoomLine();
  }
};
/* 按 Z：放大到这一句占窗口四成左右。平时点中一句，只有窄得点不准才放大一点，不会忽大忽小 */
const THIN = 60;
function zoomLine(force) {
  const s = show.find(q => q.i === sel),
    w = box.clientWidth;
  if (!s || !w) return;
  if (force || (s.end - s.t) * pps < THIN) {
    const v = clamp((force ? w * 0.42 : 170) / (s.end - s.t), 40, 260);
    lookAway();
    slideTo(v, Math.max(0, s.t - (w * 0.28) / v));
  }
}
tl.ondblclick = e => {
  const h = hitTL(...xy(e));
  if (h.k === 'pic') {
    const m = addCut(T(xy(e)[0]));
    if (m && mediaOf(h.s)) say(m);
  } else if (h.s && h.k !== 'cut') start(Math.max(0, show.find(s => s.i === h.s.i).t - 0.3));
};
box.addEventListener(
  'wheel',
  e => {
    if (!buf) return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) setZoom(pps * Math.exp(-e.deltaY * 0.003), xy(e)[0]);
    else {
      lookAway();
      box.scrollLeft += e.deltaX || e.deltaY;
    }
  },
  { passive: false }
);
let viewX = 0;
box.addEventListener('scroll', () => {
  if (box.clientWidth) viewX = box.scrollLeft;
  drawTL();
});
/* 拖下面的滚动条，也是翻到别处去看 */
box.addEventListener('pointerdown', e => e.target !== tl && lookAway());

bus.on('paint', () => {
  if (!fineOn || busy) return;
  follow();
  drawTL();
});
bus.on('word picks', () => fineOn && drawTL());
/* 要让人看见第 t 秒：不在窗口里就挪过去 */
bus.on('see', t => {
  const x = X(t);
  if (fineOn && (x < 0 || x > box.clientWidth * 0.92)) slideTo(pps, Math.max(0, t - (box.clientWidth * 0.3) / pps));
});
tl.onpointerleave = () => {
  if (hotT == null) return;
  hotW = hotT = null;
  drawTL();
};
/* 在一句上点右键：和歌词列表里是同一个菜单 */
tl.oncontextmenu = e => {
  const h = buf && canMenu() && hitTL(...xy(e));
  if (!h || !h.s || h.k === 'cut' || h.k === 'pic') return;
  e.preventDefault();
  openRight('line');
  lineMenu(h.s.i, e.clientX, e.clientY);
};
bus.on('select', (i, { go }) => {
  const s = show.find(q => q.i === i);
  if (!fineOn) return;
  if (go && s) {
    const x = X(s.t);
    if (!playing && !fitted) zoomLine();
    if (x < 0 || x > box.clientWidth * 0.85)
      if (playing || fitted || (s.end - s.t) * pps >= THIN) slideTo(pps, Math.max(0, s.t - (box.clientWidth * 0.2) / pps));
  }
  drawTL();
});
bus.on('song', () => {
  lastView = null;
  fitted = true;
  homeZoom();
});
/* 收起、去导出再回来，放大了多少、看到哪里都还在 */
let lastView = null;
bus.on('fine', on => {
  if (!on) {
    lastView = { pps, x: viewX, fitted };
    return;
  }
  const V = lastView;
  requestAnimationFrame(() => {
    if (V && !V.fitted) {
      setZoom(V.pps, 0);
      box.scrollLeft = V.x;
      drawTL();
    } else if (V) setZoom(0);
    else homeZoom();
  });
});
bus.on('bad skin', () => fineOn && drawTL());
new ResizeObserver(() => {
  if (buf && box.clientWidth) setZoom(fitted ? 0 : pps);
}).observe(box);
addEventListener('resize', paint);
$('zo').onclick = () => zoomBy(1 / 1.5);
$('zi').onclick = () => zoomBy(1.5);
$('zf').onclick = () => slideTo(0, 0);
$('zl').onclick = () => zoomLine(true);
$('zoom').oninput = e => {
  const m = box.clientWidth / dur;
  setZoom(m * (400 / m) ** (e.target.value / 100), clamp(X(now()), 0, box.clientWidth));
};
