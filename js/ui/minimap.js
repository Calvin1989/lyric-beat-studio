/* 时间轴上面的全曲总览：分段、副歌、待核对、放到哪里，方框是下面正看着的范围。
   点哪里跳到哪里；拖方框只是看别处，不动播放位置 */
const mini = $('mini'),
  m3 = mini.getContext('2d'),
  MH = 20;
let miniDrag = null;
const miniT = e => clamp((e.clientX - mini.getBoundingClientRect().left) / mini.clientWidth) * dur,
  /* 下面这一屏从第几秒到第几秒 */
  seen = () => [T(0), T(box.clientWidth)];
function drawMini() {
  const d = devicePixelRatio || 1,
    w = mini.clientWidth;
  if (!fineOn || !w || !buf) return;
  if (mini.width !== Math.round(w * d)) {
    mini.width = Math.round(w * d);
    mini.height = MH * d;
  }
  const x_ = t => (t / dur) * w;
  m3.setTransform(d, 0, 0, d, 0, 0);
  m3.fillStyle = skin.panel;
  m3.fillRect(0, 0, w, MH);
  m3.font = '11px system-ui,"Microsoft YaHei",sans-serif';
  m3.textBaseline = 'middle';
  (plan.secs || []).forEach((s, i) => {
    if (!s.L.length) return;
    const { s0, s1, cho } = s.L[0],
      a = x_(s0),
      z = Math.max(1, x_(s1) - a - 2);
    m3.fillStyle = cho ? skin.cho : i % 2 ? skin.secb : skin.seca;
    m3.fillRect(a, 3, z, MH - 6);
    if (cho && z > 30) {
      m3.fillStyle = skin.chot;
      m3.fillText('副歌', a + 5, MH / 2 + 0.5);
    }
  });
  m3.fillStyle = '#e2660f';
  for (const s of show)
    if (bad.has(s.i)) {
      m3.beginPath();
      m3.arc(x_(s.t), MH - 4, 2.5, 0, 7);
      m3.fill();
    }
  const [a, b] = seen();
  if (b - a < dur * 0.995) {
    /* 方框外面压淡，里面就是下面正看着的 */
    m3.globalAlpha = 0.55;
    m3.fillStyle = skin.panel;
    m3.fillRect(0, 0, x_(a), MH);
    m3.fillRect(x_(b), 0, w - x_(b), MH);
    m3.globalAlpha = 1;
    m3.strokeStyle = skin.ink;
    m3.lineWidth = 1.5;
    m3.beginPath();
    m3.roundRect(x_(a) + 1, 1, Math.max(4, x_(b - a) - 2), MH - 2, 4);
    m3.stroke();
  }
  m3.fillStyle = skin.ink;
  m3.fillRect(x_(now()) - 1, 0, 2, MH);
}
const miniSeek = (t, go = seek) => {
  go(t);
  const [a, b] = seen();
  if (t < a || t > b) lookAt(t, 0.3);
};
mini.onpointerdown = e => {
  if (!buf || busy || tap || e.button) return;
  mini.setPointerCapture(e.pointerId);
  const t = miniT(e),
    [a, b] = seen();
  miniDrag = { t, x: e.clientX, a, pan: b - a < dur * 0.995 && t >= a && t <= b };
  if (!miniDrag.pan) miniSeek(t);
};
mini.onpointermove = e => {
  const D = miniDrag,
    t = miniT(e);
  if (!D) {
    const [a, b] = buf ? seen() : [0, 0];
    mini.style.cursor = b - a < dur * 0.995 && t >= a && t <= b ? 'grab' : 'pointer';
    return;
  }
  if (!D.moved && Math.abs(e.clientX - D.x) < 3) return;
  D.moved = true;
  if (D.pan) {
    lookAway();
    lookAt(D.a + t - D.t);
  } else miniSeek(t, scrub);
};
mini.onpointerup = mini.onpointercancel = e => {
  const D = miniDrag;
  miniDrag = null;
  if (!D || (D.pan && D.moved) || dropHead()) return;
  if (D.pan && e.type === 'pointerup') seek(D.t);
  /* 停着的时候，跳到哪一句就选中哪一句，和播放条一样 */
  const x = !playing && lineAt(now());
  if (x) select(x.i, false);
};
bus.on('paint bad fine edited song skin', drawMini);
box.addEventListener('scroll', drawMini);
new ResizeObserver(drawMini).observe(mini);
