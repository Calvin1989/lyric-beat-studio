/* 天气：唱到“下雨”就下一阵雨，这一句唱完再慢慢停。画在字后面、背景前面，深底用亮的，浅底用暗的。
   k 现在有多大（0 到 1），t 第几秒，lit 是不是深底，W H 画面，u 画面短边。每一滴的位置都由编号算出来，预览和导出一模一样 */
const SKIES = {
  rain: {
    n: '下雨',
    draw(k, t, lit, W, H, u) {
      g.strokeStyle = lit ? '#e8f3ff' : '#46586a';
      g.lineCap = 'round';
      /* 三层：远的细、慢、淡，近的粗、快 */
      [
        [120, 0.05, 0.0014, 1.5, 0.34],
        [80, 0.085, 0.0022, 2.1, 0.46],
        [34, 0.15, 0.0034, 2.9, 0.55]
      ].forEach(([n, len, w, v, al], j) => {
        g.globalAlpha = al * k;
        g.lineWidth = u * w;
        g.beginPath();
        for (let i = 0; i < n * k; i++) {
          const s = j * 100 + i,
            y = ((rnd(s) + (t * v) / 1.3) % 1) * 1.3 - 0.15,
            x = ((rnd(s + 0.5) + Math.floor(rnd(s) + (t * v) / 1.3) * 0.37) % 1) * 1.2 - 0.05;
          g.moveTo(x * W - y * H * 0.14, y * H);
          g.lineTo(x * W - y * H * 0.14 - len * u * 0.14, y * H + len * u);
        }
        g.stroke();
      });
    }
  },
  snow: {
    n: '下雪',
    draw(k, t, lit, W, H, u) {
      const c = softDot(lit ? '#ffffff' : '#8ea4ba');
      for (let i = 0; i < 130 * k; i++) {
        const d = rnd(i + 0.3) ** 2,
          r = u * (0.004 + 0.02 * d),
          y = ((rnd(i) + t * (0.05 + 0.1 * d)) % 1) * 1.1 - 0.05,
          x = rnd(i + 0.7) * W + Math.sin(t * (0.5 + rnd(i + 5)) + i) * u * 0.035;
        g.globalAlpha = k * (0.45 + 0.45 * rnd(i + 9));
        g.drawImage(c, x - r, y * H - r, r * 2, r * 2);
      }
    }
  },
  petals: {
    n: '飘花瓣',
    draw(k, t, lit, W, H, u) {
      drift(44, k, t, W, H, u * 1.35, (i, r) => {
        g.fillStyle = i % 3 ? '#f7b3c6' : '#ee8fab';
        g.beginPath();
        g.moveTo(0, r);
        g.bezierCurveTo(-r * 0.95, r * 0.3, -r * 0.75, -r * 0.8, -r * 0.12, -r);
        g.lineTo(0, -r * 0.76);
        g.lineTo(r * 0.12, -r);
        g.bezierCurveTo(r * 0.75, -r * 0.8, r * 0.95, r * 0.3, 0, r);
        g.fill();
      });
    }
  },
  leaves: {
    n: '飘落叶',
    draw(k, t, lit, W, H, u) {
      const C = ['#d9772b', '#c4502d', '#e0a53a'];
      drift(28, k, t, W, H, u * 1.8, (i, r) => {
        g.fillStyle = C[i % 3];
        g.beginPath();
        g.moveTo(0, r);
        g.quadraticCurveTo(-r * 0.95, 0, 0, -r);
        g.quadraticCurveTo(r * 0.95, 0, 0, r);
        g.fill();
        g.strokeStyle = '#7a3a1c';
        g.lineWidth = r * 0.07;
        g.beginPath();
        g.moveTo(0, r * 1.35);
        g.lineTo(0, -r * 0.6);
        g.stroke();
      });
    }
  },
  stars: {
    n: '划流星',
    draw(k, t, lit, W, H, u) {
      const col = lit ? '#fff6d8' : '#a8762c',
        c = softDot(col);
      for (let i = 0; i < 46 * k; i++) {
        const r = u * (0.003 + 0.007 * rnd(i + 2));
        g.globalAlpha = k * (0.35 + 0.65 * Math.abs(Math.sin(t * (0.8 + rnd(i)) + i * 2.1)));
        g.drawImage(c, rnd(i + 0.4) * W - r, rnd(i + 0.8) * H * 0.62 - r, r * 2, r * 2);
      }
      /* 一颗接一颗，每 0.7 秒划过去一颗 */
      for (let j = 0; j < 2; j++) {
        const n = Math.floor(t / 0.7) - j,
          a = t - n * 0.7,
          p = a / 1.1;
        if (p > 1) continue;
        const L = u * (0.26 + 0.2 * rnd(n + 3)),
          x = W * (0.35 + 0.7 * rnd(n)) - p * u * 0.75,
          y = H * (0.02 + 0.3 * rnd(n + 1)) + p * u * 0.36,
          G = g.createLinearGradient(x, y, x + L * 0.9, y - L * 0.43);
        G.addColorStop(0, swapColor.fn(lit ? '#ffffff' : col));
        G.addColorStop(1, `rgba(${rgbOf(swapColor.fn(col))},0)`);
        g.globalAlpha = k * Math.sin(p * Math.PI);
        g.strokeStyle = G;
        g.lineWidth = u * 0.0075;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + L * 0.9, y - L * 0.43);
        g.stroke();
      }
    }
  }
};
/* 边上化开的一个圆点 */
const dotMemo = new Map();
function softDot(col) {
  const v = swapColor.fn(col);
  let c = dotMemo.get(v);
  if (!c) {
    c = blankPic(48);
    const q = c.getContext('2d'),
      G = q.createRadialGradient(24, 24, 0, 24, 24, 24);
    G.addColorStop(0, `rgba(${rgbOf(v)},1)`);
    G.addColorStop(0.45, `rgba(${rgbOf(v)},0.85)`);
    G.addColorStop(1, `rgba(${rgbOf(v)},0)`);
    q.fillStyle = G;
    q.fillRect(0, 0, 48, 48);
    if (dotMemo.size > 12) dotMemo.clear();
    dotMemo.set(v, c);
  }
  return c;
}
/* 一片片打着转往下飘，边飘边被风往一边带 */
function drift(n, k, t, W, H, u, draw) {
  for (let i = 0; i < n * k; i++) {
    const d = rnd(i + 0.2),
      v = rnd(i) + t * (0.09 + 0.08 * d),
      p = v % 1,
      s = i + Math.floor(v) * 31;
    g.save();
    g.globalAlpha = k * (0.6 + 0.4 * d);
    g.translate((rnd(s + 0.6) * 1.3 - 0.1 - p * 0.22) * W + Math.sin(t * 1.3 + i) * u * 0.04, (p * 1.16 - 0.08) * H);
    g.rotate(t * (0.6 + rnd(i + 4)) * (i % 2 ? 1 : -1) + i);
    /* 翻面：左右压扁再展开 */
    g.scale(0.35 + 0.65 * Math.abs(Math.cos(t * (0.9 + rnd(i + 8)) + i)), 1);
    draw(i, u * (0.011 + 0.014 * d));
    g.restore();
  }
}
/* 第 t 秒是什么天气、有多大。挨着的两句都在下雨，中间不会停 */
function skyAt(t) {
  const R = {};
  for (const x of show) {
    if (x.t > t) break;
    if (!x.m || !SKIES[x.m.put] || t < x.m.t || t > x.end + 2.4) continue;
    const k = clamp((t - x.m.t + 0.05) / 0.7) * clamp(1 - (t - x.end) / 2.4);
    R[x.m.put] = Math.max(R[x.m.put] || 0, k);
  }
  return R;
}
/* col 是这个背景上字的颜色：字是亮的，说明底是深的。L 正在写哪一句，左边那些会动的小样编号是负的，不下雨 */
function weather(t, col, L) {
  if (pen.mute || (L && L.i < 0)) return;
  const R = skyAt(t);
  if (!Object.keys(R).length) return;
  const lit = toLab(hex(col))[0] > 0.6;
  onBase(() => {
    for (const k in R) {
      g.save();
      SKIES[k].draw(R[k], t, lit, cv.width, cv.height, Math.min(cv.width, cv.height));
      g.restore();
    }
  });
}
