/* 换段时的转场。D 是多少秒；draw(u, old, now, o)：u 从 0 到 1，old() 画旧画面，now() 画新画面，
   o.seed 随机种子，o.ch 新一段的第一个字。想加一种，照着写一条，界面里会自动出现 */
const ragged = (n, seed, a) =>
  Array.from({ length: n + 1 }, (_, i) => (rnd(seed + i * 1.7) - 0.5) * a + Math.sin(i * 0.9 + seed) * a * 0.5);
/* 找一个字里笔画最粗的地方，镜头从那里穿过去 */
const holeMemo = new Map();
function thickSpot(ch, k) {
  const id = ch + k + (S.zh || 0) + (S.font ?? '');
  let r = holeMemo.get(id);
  if (r) return r;
  const N = 150,
    c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.font = font(k, 110, isC(ch));
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(ch, N / 2, N / 2);
  const d = x.getImageData(0, 0, N, N).data,
    D = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) D[i] = d[i * 4 + 3] > 128 ? 999 : 0;
  for (let y = 1; y < N; y++)
    for (let i = y * N + 1; i < y * N + N - 1; i++)
      D[i] = Math.min(D[i], D[i - 1] + 1, D[i - N] + 1, D[i - N - 1] + 1.4, D[i - N + 1] + 1.4);
  let b = 0;
  for (let y = N - 2; y > 0; y--)
    for (let i = y * N + N - 2; i > y * N; i--) {
      D[i] = Math.min(D[i], D[i + 1] + 1, D[i + N] + 1, D[i + N + 1] + 1.4, D[i + N - 1] + 1.4);
      if (D[i] > D[b]) b = i;
    }
  r = { x: ((b % N) - N / 2) / 110, y: (Math.floor(b / N) - N / 2) / 110, r: Math.max(0.02, D[b] / 110) };
  holeMemo.set(id, r);
  return r;
}
/* 一团不规则的洞，越来越大 */
function blobs(u, seed, W, H, n) {
  const P = new Path2D(),
    R = Math.hypot(W, H);
  for (let i = 0; i < n; i++) {
    const x = W * (0.12 + 0.76 * rnd(seed + i * 3)),
      y = H * (0.12 + 0.76 * rnd(seed + i * 3 + 1)),
      t0 = i ? 0.28 * rnd(seed + i * 3 + 2) : 0,
      p = clamp((u - t0) / (1 - t0));
    if (p <= 0) continue;
    const r = R * 0.62 * p ** 1.9 + R * 0.02 * p;
    for (let a = 0; a <= 48; a++) {
      const h = (a / 48) * Math.PI * 2,
        q = r * (0.82 + 0.13 * Math.sin(h * 5 + i * 2) + 0.07 * Math.sin(h * 11 + seed) + 0.04 * Math.sin(h * 23 + i));
      if (a) P.lineTo(x + Math.cos(h) * q, y + Math.sin(h) * q);
      else P.moveTo(x + q, y);
    }
    P.closePath();
  }
  return P;
}
const inkMask = document.createElement('canvas');
const CUTS = {
  basic: { n: '简单换场', D: 0.45 },
  tear: {
    n: '撕纸',
    D: 0.75,
    draw(u, old, now, o) {
      const W = cv.width,
        H = cv.height,
        c = onSheet('cut', old),
        n = 26,
        e = ragged(n, o.seed, W * 0.035),
        q = u < 0.22 ? 0 : (u - 0.22) / 0.78,
        fall = q * q,
        rip = clamp(u / 0.22);
      now();
      const X = i => W * (0.56 - 0.12 * (i / n)) + e[i],
        half = d => {
          g.beginPath();
          g.moveTo(d < 0 ? -9 : W + 9, -9);
          for (let i = 0; i <= n; i++) g.lineTo(X(i), (H * i) / n + (i === n ? 9 : i ? 0 : -9));
          g.lineTo(d < 0 ? -9 : W + 9, H + 9);
          g.closePath();
        };
      if (rip < 1) {
        /* 先从上往下裂开一条缝 */
        g.drawImage(c, 0, 0);
        g.strokeStyle = '#fffaf0';
        g.lineWidth = W * 0.012;
        g.lineJoin = 'round';
        g.beginPath();
        for (let i = 0; i <= n * rip; i++) g.lineTo(X(i), (H * i) / n);
        g.stroke();
        return;
      }
      for (const d of [-1, 1]) {
        g.save();
        g.translate(W / 2 + d * W * 0.5, H * 1.1);
        g.rotate(d * (0.06 * q + 0.42 * fall));
        g.translate(-W / 2 - d * W * 0.5 + d * (W * 0.05 * q + W * 0.62 * fall), -H * 1.1 + H * 0.25 * fall);
        g.shadowColor = 'rgba(0,0,0,.5)';
        g.shadowBlur = 40;
        g.fillStyle = '#fffaf0';
        half(d);
        g.fill();
        g.shadowColor = 'transparent';
        g.save();
        g.translate(d * W * 0.011, 0);
        half(d);
        g.clip();
        g.translate(-d * W * 0.011, 0);
        g.drawImage(c, 0, 0);
        g.restore();
        g.restore();
      }
    }
  },
  page: {
    n: '翻页',
    D: 0.8,
    draw(u, old, now) {
      const W = cv.width,
        H = cv.height,
        c = onSheet('cut', old),
        p = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2,
        sl = W * 0.1 * Math.sin(p * Math.PI),
        x = W * (1.06 - 1.12 * p),
        w = Math.min(W - x, W * 0.36) * Math.min(1, p * 5);
      now();
      /* 还没翻过去的部分 */
      g.save();
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(x + sl, 0);
      g.lineTo(x - sl, H);
      g.lineTo(0, H);
      g.clip();
      g.drawImage(c, 0, 0);
      g.restore();
      /* 落在新一页上的影子 */
      const s = g.createLinearGradient(x, 0, x + W * 0.16, 0);
      s.addColorStop(0, 'rgba(0,0,0,.5)');
      s.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = s;
      g.beginPath();
      g.moveTo(x + sl, 0);
      g.lineTo(x + sl + W * 0.16, 0);
      g.lineTo(x - sl + W * 0.16, H);
      g.lineTo(x - sl, H);
      g.fill();
      /* 卷起来的背面 */
      g.save();
      g.beginPath();
      g.moveTo(x + sl, 0);
      g.lineTo(x + sl - w, 0);
      g.quadraticCurveTo(x - w * 1.05, H / 2, x - sl - w, H);
      g.lineTo(x - sl, H);
      g.closePath();
      const q = g.createLinearGradient(x - w, 0, x + sl, 0);
      [
        [0, '#cfc6b6'],
        [0.25, '#fffdf7'],
        [0.65, '#ece4d6'],
        [1, '#a89f90']
      ].forEach(([a, v]) => q.addColorStop(a, v));
      g.shadowColor = 'rgba(0,0,0,.4)';
      g.shadowBlur = 34;
      g.shadowOffsetX = -10;
      g.fillStyle = q;
      g.fill();
      g.restore();
    }
  },
  burn: {
    n: '胶片烧灼',
    D: 0.8,
    draw(u, old, now, o) {
      const W = cv.width,
        H = cv.height,
        M = Math.min(W, H),
        P = blobs(u, o.seed, W, H, 5);
      old();
      g.lineJoin = 'round';
      for (const [w, c, a] of [
        [0.16, '#3a1206', 0.45],
        [0.085, '#1a0703', 0.85],
        [0.05, '#ff5a1f', 0.8],
        [0.024, '#ffd27a', 1]
      ]) {
        g.save();
        g.globalAlpha = a;
        g.lineWidth = M * w;
        g.strokeStyle = c;
        g.stroke(P);
        g.restore();
      }
      g.save();
      g.clip(P);
      now();
      g.restore();
      g.fillStyle = `rgba(255,190,110,${0.12 * Math.sin(u * Math.PI)})`;
      g.fillRect(0, 0, W, H);
    }
  },
  letter: {
    n: '穿过字母',
    D: 0.85,
    draw(u, old, now, o) {
      const W = cv.width,
        H = cv.height,
        k = fk(o.k),
        h = thickSpot(o.ch, k),
        s0 = Math.min(W, H) * 0.62,
        s1 = (Math.hypot(W, H) * 0.56) / h.r,
        p = clamp(u / 0.94),
        z = s0 * (s1 / s0) ** (p ** 2.1) * Math.min(1, 0.4 + 0.6 * out(u / 0.12)),
        f = clamp((p - 0.12) / 0.5);
      g.save();
      g.translate(W / 2, H / 2);
      g.scale(1 + 0.4 * p, 1 + 0.4 * p);
      g.translate(-W / 2, -H / 2);
      old();
      g.restore();
      if (p >= 1) {
        now();
        return;
      }
      const shape = () => {
        g.translate(W / 2 - h.x * z * f, H / 2 - h.y * z * f);
        const q = Math.min(1, 900 / z);
        g.scale(1 / q, 1 / q);
        g.font = font(k, z * q, isC(o.ch));
        g.textAlign = 'center';
        g.textBaseline = 'middle';
      };
      g.save();
      shape();
      g.lineJoin = 'round';
      g.lineWidth = Math.min(z, 900) * 0.028;
      g.strokeStyle = '#ffffff';
      g.shadowColor = 'rgba(0,0,0,.5)';
      g.shadowBlur = 40;
      g.strokeText(o.ch, 0, 0);
      g.restore();
      const c = onSheet('cut', () => {
        now();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'destination-in';
        shape();
        g.fillStyle = '#000000';
        g.fillText(o.ch, 0, 0);
      });
      lay(c);
    }
  },
  ink: {
    n: '墨水晕开',
    D: 0.9,
    draw(u, old, now, o) {
      const W = cv.width,
        H = cv.height,
        M = Math.min(W, H);
      old();
      /* 边缘发虚的墨团，当遮罩用：画得很小再放大，边自然就虚了 */
      const k = 14,
        m = (inkMask.width = Math.ceil(W / k)) && inkMask,
        x = ((m.height = Math.ceil(H / k)), m.getContext('2d'));
      x.scale(1 / k, 1 / k);
      x.fill(blobs(u, o.seed, W, H, 4));
      const c = onSheet('cut', () => {
        now();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'destination-in';
        g.imageSmoothingQuality = 'high';
        g.drawImage(m, 0, 0, W, H);
      });
      castInk(c, '#0d0f14', M * 0.03, 0, 0, 0.75 * (1 - u));
      lay(c);
    }
  },
  spin: {
    n: '甩镜头',
    D: 0.42,
    draw(u, old, now, o) {
      const W = cv.width,
        H = cv.height,
        d = o.seed % 2 < 1 ? 1 : -1,
        q = u < 0.5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3,
        v = Math.min(u, 1 - u) ** 2 * 4,
        n = v > 0.05 ? 7 : 1,
        a = q < 0.995 && onSheet('cut', old),
        c = q > 0.005 && onSheet('cut2', now);
      for (let i = 0; i < n; i++) {
        g.globalAlpha = 1 / (i + 1);
        const x = -d * q * W + (i - (n - 1) / 2) * v * W * 0.036;
        if (a) g.drawImage(a, x, 0);
        if (c) g.drawImage(c, x + d * W, 0);
      }
      g.globalAlpha = 1;
    }
  }
};
const CUT_OF = [
  ['spin', 'letter', 'tear'],
  ['page', 'spin', 'letter'],
  ['burn', 'page', 'letter'],
  ['letter', 'spin', 'burn'],
  ['ink', 'burn', 'page'],
  ['page', 'ink', 'spin'],
  ['letter', 'spin', 'tear'],
  ['page', 'ink', 'tear'],
  ['tear', 'page', 'ink'],
  ['burn', 'letter', 'ink'],
  ['spin', 'letter', 'burn'],
  ['ink', 'page', 'ink'],
  ['page', 'ink', 'tear']
];
/* 自动：每种画面有三种合适的，按段落轮着用 */
function cutOf(p, x) {
  if (CUTS[S.cut]) return S.cut;
  if (x.cho && !p.cho) return S.burst ? 'basic' : 'letter';
  const n = plan.secs.findIndex(s => s.id === x.sec);
  return (CUT_OF[x.st] || CUT_OF[8])[Math.max(0, n) % 3];
}
/* 转场从什么时候开始：趁上一句唱完的空当先动起来，新一句唱第一个词时已经基本到位 */
function cutAt(p, x) {
  const id = cutOf(p, x),
    D = CUTS[id].D;
  if (id === 'basic') return { id, a: x.t, D };
  const free = x.t - lastOf(p.W).t - 0.3;
  return { id, a: x.t - clamp(free, 0.06, D * 0.62), D };
}
