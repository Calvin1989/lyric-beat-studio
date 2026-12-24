/* 时间轴：标尺、歌词块、波形。拖动歌词块改时间，拖两端改开始和结束，选中后可以拖单个词 */
const tl = $('tl'),
  box = $('tlbox'),
  c2 = tl.getContext('2d');
let pps = 60,
  drag = null,
  hold = 0,
  fitted = true;
const RU = 24,
  LY = 26,
  LH = 46,
  WY = 78,
  WH = 58,
  TH = 142;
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
let sliding = () => {};
function slideTo(v, x) {
  sliding();
  const p0 = pps,
    a = box.scrollLeft;
  v = clamp(v, Math.max(1, box.clientWidth / dur), 400);
  hold = Math.max(hold, Date.now() + 320);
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
function drawTL() {
  const d = devicePixelRatio || 1,
    w = box.clientWidth;
  if (!w) return;
  if (tl.width !== Math.round(w * d)) {
    tl.width = Math.round(w * d);
    tl.height = TH * d;
    tl.style.width = w + 'px';
    tl.style.height = TH + 'px';
  }
  c2.setTransform(d, 0, 0, d, 0, 0);
  c2.fillStyle = '#17181b';
  c2.fillRect(0, 0, w, TH);
  if (!buf) return;
  const a = T(0),
    b = T(w),
    t = now();
  c2.font = '12px system-ui,"Microsoft YaHei",sans-serif';
  c2.textBaseline = 'middle';
  c2.textAlign = 'left';
  const st = [0.5, 1, 2, 5, 10, 15, 30, 60].find(s => s * pps > 64) || 60;
  for (let q = Math.floor(a / st) * st; q <= b; q += st) {
    const x = X(q);
    c2.fillStyle = '#3b3e45';
    c2.fillRect(x, RU - 7, 1, 7);
    c2.fillStyle = '#8d929c';
    c2.fillText(st < 1 ? fmt(q) + (q % 1 ? '.5' : '') : fmt(q), x + 4, 11);
  }
  c2.fillStyle = '#1c1e22';
  c2.fillRect(0, WY, w, WH);
  if (pps > 14) {
    c2.fillStyle = '#2c2f36';
    for (const q of beats) if (q >= a && q <= b) c2.fillRect(X(q), WY, 1, WH);
  }
  const mx = peaks.mx || (peaks.mx = peaks.reduce((m, v) => Math.max(m, v), 0.01));
  for (let x = 0; x < w; x += 3) {
    const i = Math.floor(T(x) * 100),
      j = Math.max(i + 1, Math.floor(T(x + 3) * 100));
    if (x + box.scrollLeft > dur * pps) break;
    let m = 0;
    for (let k = i; k < j; k += Math.max(1, (j - i) >> 4)) m = Math.max(m, peaks[k] || 0);
    const h = (m / mx) * (WH - 10) + 1;
    c2.fillStyle = X(t) > x ? '#a9afba' : '#5b606b';
    c2.fillRect(x, WY + WH / 2 - h / 2, 2, h);
  }
  for (const s of show) {
    if (s.end < a || s.t > b) continue;
    const x = X(s.t),
      z = Math.max(3, X(s.end) - x - 1.5),
      on = s.i === sel,
      cur = t >= s.t && t < s.end;
    c2.fillStyle = on ? '#ff6b35' : cur ? '#5d6472' : '#3c414b';
    c2.beginPath();
    c2.roundRect(x, LY, z, LH, 5);
    c2.fill();
    if (z > 22) {
      c2.save();
      c2.beginPath();
      c2.rect(x, LY, z - 4, LH);
      c2.clip();
      c2.fillStyle = on ? '#1b0d06' : '#e6e8ec';
      const L = S.lines[s.i];
      if (on && z / s.W.length > 26) {
        c2.font = '12px system-ui,"Microsoft YaHei",sans-serif';
        s.W.forEach((q, k) => {
          const xx = X(q.t);
          if (k === selW) {
            c2.fillStyle = '#ffd9c7';
            c2.fillRect(xx, LY, Math.max(4, X(s.W[k + 1] ? s.W[k + 1].t : s.end) - xx), LH);
          }
          c2.fillStyle = '#1b0d06';
          if (k) c2.fillRect(xx, LY + 4, 1.5, LH - 8);
          const room = X(s.W[k + 1] ? s.W[k + 1].t : s.end) - xx - 7;
          if (room > 9) {
            c2.save();
            c2.beginPath();
            c2.rect(xx, LY, room + 5, LH);
            c2.clip();
            c2.fillText(q.w, xx + (k ? 5 : 9), LY + LH / 2);
            c2.restore();
          }
        });
      } else {
        c2.font = '12px system-ui,"Microsoft YaHei",sans-serif';
        const p = Math.max(x, 0) + 8;
        c2.fillText(L.text, p, LY + (L.tr ? 16 : LH / 2));
        if (L.tr) {
          c2.globalAlpha = 0.75;
          c2.font = '12px system-ui,"Microsoft YaHei",sans-serif';
          c2.fillText(L.tr, p, LY + 32);
        }
      }
      c2.restore();
    }
    const who_ = S.lines[s.i].who;
    if (who_ != null && S.who[who_]) {
      c2.fillStyle = S.who[who_].c;
      c2.fillRect(x + 1, LY + LH - 4, Math.max(2, z - 2), 4);
    }
    if (on && z > 26) {
      c2.fillStyle = '#1b0d06';
      for (const q of [x + 3, x + z - 5]) c2.fillRect(q, LY + 13, 2.5, LH - 26);
    }
    if (S.lines[s.i].fix && !on && z > 12) {
      c2.fillStyle = '#7fb8a0';
      c2.fillRect(x + 3, LY + LH - 5, Math.min(18, z - 6), 2.5);
    }
    if (bad.has(s.i) && !on) {
      c2.fillStyle = '#ff9d5c';
      c2.beginPath();
      c2.arc(x + Math.min(z - 4, z / 2 + 99), LY + 6, 2.5, 0, 7);
      c2.fill();
    }
  }
  c2.fillStyle = '#fff';
  const px = X(t);
  c2.fillRect(px - 0.75, 0, 1.5, TH);
  c2.beginPath();
  c2.moveTo(px - 6, 0);
  c2.lineTo(px + 6, 0);
  c2.lineTo(px, 9);
  c2.fill();
}
function follow() {
  if (!playing || drag || Date.now() < hold) return;
  const x = X(now()),
    w = box.clientWidth;
  if (x < 0 || x > w * 0.85) slideTo(pps, Math.max(0, now() - (w * 0.15) / pps));
}
function hitTL(x, y) {
  if (y < LY || y > LY + LH) return { k: 'seek' };
  const e = 7,
    on = show.find(s => s.i === sel);
  for (const s of on ? [on, ...show] : show) {
    const a = X(s.t),
      b = X(s.end);
    if (x < a - (s === on ? e : 0) || x > b + (s === on ? e : 0)) continue;
    const q = Math.min(9, (b - a) / 4);
    if (s === on && (b - a) / s.W.length > 26) {
      const k = s.W.findIndex((w, i) => i && Math.abs(X(w.t) - x) < 5);
      if (k > 0) return { k: 'word', s, w: k };
    }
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
  if (h.k === 'seek') {
    drag = { k: 'seek' };
    setHeld('time');
    seek(T(x));
    return;
  }
  if (playing) stop();
  const was = sel === h.s.i;
  select(h.s.i, false);
  setHeld('time');
  drag = {
    k: h.k === 'word' && !was ? 'move' : h.k,
    w: h.w,
    i: sel,
    x,
    B: shot(sel),
    R: S.ripple ? rippleShot(sel) : null,
    moved: false,
    was
  };
  if (drag.k === 'word') pickWord(drag.w);
  else if (selW >= 0) pickWord(-1);
};
tl.onpointermove = e => {
  const [x, y] = xy(e);
  if (!drag) {
    const h = buf && hitTL(x, y),
      on = h && h.s && h.s.i === sel;
    tl.style.cursor =
      !h || h.k === 'seek'
        ? 'pointer'
        : h.k === 'move' && on
          ? 'grab'
          : h.k === 'move' || (h.k === 'word' && !on)
            ? 'pointer'
            : 'ew-resize';
    return;
  }
  if (drag.k === 'seek') {
    if (!playing) seek(T(x));
    return;
  }
  if (!drag.moved && Math.abs(x - drag.x) < 3) return;
  drag.moved = true;
  drag.alt = e.altKey;
  const d = (x - drag.x) / pps,
    B = drag.B,
    sn = t => (S.snap && !e.altKey ? near(onsets, t, 5 / pps) : t);
  if (drag.k === 'move') drag.R ? rippleTo(drag.R, B, sn(B.s.t + d) - B.s.t) : moveTo(B, sn(B.s.t + d) - B.s.t);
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
  if (!g_ || g_.k === 'seek') return;
  if (g_.moved) {
    bus.emit('times');
    commit();
    const s1 = show.find(q => q.i === g_.i),
      d = s1 ? s1.t - g_.B.s.t : 0;
    if (g_.k === 'word') pinWord(g_.i, g_.w);
    if (g_.k === 'word' || g_.R || g_.alt) previewLine(g_.k === 'r');
    else
      settleDrag(g_.i, g_.k, d).then(ok => {
        if (ok) bus.emit('note', '中间的词已经重新听过，贴回人声了。');
        previewLine(g_.k === 'r');
      });
  } else {
    const s = show.find(q => q.i === g_.i);
    if (g_.k === 'word') seek(s.W[g_.w].t);
    else seek(s.t + 0.001);
    if (!g_.was && !fitted) zoomLine();
  }
};
/* 句子在时间轴上太窄、不好拖的时候，放大到它占窗口四成左右 */
function zoomLine(force) {
  const s = show.find(q => q.i === sel),
    w = box.clientWidth;
  if (!s || !w) return;
  if (force || (s.end - s.t) * pps < 170) {
    const v = clamp((w * 0.42) / (s.end - s.t), 40, 260);
    slideTo(v, Math.max(0, s.t - (w * 0.28) / v));
    hold = Date.now() + 2500;
  }
}
tl.ondblclick = e => {
  const h = hitTL(...xy(e));
  if (h.s) start(Math.max(0, show.find(s => s.i === h.s.i).t - 0.3));
};
box.addEventListener(
  'wheel',
  e => {
    if (!buf) return;
    e.preventDefault();
    hold = Date.now() + 2500;
    if (e.ctrlKey || e.metaKey) setZoom(pps * Math.exp(-e.deltaY * 0.003), xy(e)[0]);
    else box.scrollLeft += e.deltaX || e.deltaY;
  },
  { passive: false }
);
let viewX = 0;
box.addEventListener('scroll', () => {
  if (box.clientWidth) viewX = box.scrollLeft;
  drawTL();
});
box.addEventListener('pointerdown', () => (hold = Date.now() + 2500));

bus.on('paint', () => {
  if (!fineOn || busy) return;
  follow();
  drawTL();
});
bus.on('word', () => fineOn && drawTL());
bus.on('select', (i, { go }) => {
  const s = show.find(q => q.i === i);
  if (!fineOn) return;
  if (go && s) {
    const x = X(s.t);
    if (!playing && !fitted) zoomLine();
    if (x < 0 || x > box.clientWidth * 0.85)
      if (playing || fitted || (s.end - s.t) * pps >= 170) slideTo(pps, Math.max(0, s.t - (box.clientWidth * 0.2) / pps));
  }
  drawTL();
});
bus.on('song', () => {
  lastView = null;
  if (box.clientWidth) setZoom(0);
  fitted = true;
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
    } else setZoom(0);
  });
});
bus.on('bad', () => fineOn && drawTL());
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
