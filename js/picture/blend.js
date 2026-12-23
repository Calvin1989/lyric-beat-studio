/* 歌词融进画面：字不是贴在最上面，而是画面里的一样东西。
   每种背景写一条，决定字从哪里出来、被什么挡住、光怎么照到它。
   inside(名字, L, t, b, 前景, 写字)：没有歌词或者关掉这个功能时，照旧先画前景再写字 */
/* 贴着字的颜色层再画一笔，只画在有字的地方 */
const onInk = fn => {
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  fn(cv.width, cv.height);
  g.restore();
};
/* 从 hz 这条线后面升起来：每个词在自己该唱的时刻出发，很快到位，所以仍然卡得住点 */
function riseFrom(hz, L, t, front, text, { ms = 0.4, light, back, over } = {}) {
  const old = pen.later,
    Q = (pen.later = []);
  pen.mix = { ms, from: y => Math.max(0, hz - y) + cv.height * 0.06, back, over };
  let c;
  try {
    c = onSheet('ink', () => {
      text();
      if (light) onInk(light);
    });
  } finally {
    pen.mix = null;
    pen.later = old;
  }
  /* 有人把字拖到了线下面，就不能再被前景挡住 */
  const B = pen.box,
    low = B && B.y + B.h * 0.8 > hz;
  if (low) front();
  lay(c);
  if (!low) front();
  for (const f of Q) f();
  return c;
}
const flat = (L, t, front, text, mix) => {
  front();
  pen.mix = mix || null;
  try {
    return onSheet('ink', text);
  } finally {
    pen.mix = null;
  }
};
const BLEND = {
  /* 花砖：字像嵌在墙里，上边有暗影，下边有亮边 */
  tile(L, t, b, front, text) {
    const c = flat(L, t, front, text);
    castInk(c, '#24060f', 0, -5, -6, 0.9);
    castInk(c, '#f0a92e', 0, 4, 5, 0.55);
    lay(c);
  },
  /* 公路：从山后升起，下半边被夕阳照红 */
  road(L, t, b, front, text) {
    const H = cv.height;
    riseFrom(H * 0.7, L, t, front, text, {
      light: W => {
        const s = g.createLinearGradient(0, H * 0.08, 0, H * 0.56);
        s.addColorStop(0, 'rgba(255,190,110,0)');
        s.addColorStop(1, 'rgba(255,120,80,.62)');
        g.fillStyle = s;
        g.fillRect(0, 0, W, H);
      }
    });
  },
  /* 舞厅：灯球的光斑从字上扫过去 */
  disco(L, t, b, front, text) {
    const c = flat(L, t, front, () => {
      text();
      onInk((W, H) => {
        const D = ['#ff6f5e', '#ffd15c', '#5fd8c8', '#ff8fc0'];
        for (let i = 0; i < 26; i++) {
          const a = rnd(i) * 6.283 + b.x * 0.16,
            q = 0.25 + rnd(i + 50) * 0.8;
          g.globalAlpha = i % 2 === b.i % 2 ? 0.55 + 0.45 * b.p : 0.42;
          g.fillStyle = D[i % 4];
          g.beginPath();
          g.ellipse(W / 2 + Math.cos(a) * q * W * 0.6, H * 0.62 + Math.sin(a) * q * H * 0.3, W * 0.045, W * 0.03, a, 0, 7);
          g.fill();
        }
      });
    });
    castInk(c, '#ffd9a0', 34, 0, 0, 0.35 + 0.35 * b.p);
    lay(c);
  },
  /* 雨夜：字写在玻璃上，笔画往下淌水，雨滴滑过时把字放大、翻转 */
  rain(L, t, b, front, text) {
    const c = flat(L, t, front, text, {
      over(I, W0, t_, X, Y, col, z) {
        g.save();
        g.strokeStyle = g.fillStyle = col(0);
        g.lineCap = 'round';
        I.items.forEach((o, i) => {
          const a = t_ - o.w.t - 0.25;
          if (a < 0) return;
          const zz = z * (o.m || 1);
          for (let k = 0; k < 3; k++) {
            const s = i * 7 + k * 3 + 1,
              v = 0.25 + 0.75 * rnd(s),
              len = zz * 0.9 * v * (1 - Math.exp(-a * (0.5 + v))),
              x = X + o.x + (rnd(s + 5) - 0.5) * o.q * 0.86,
              y = Y + o.y + zz * 0.24,
              w = zz * (0.016 + 0.014 * rnd(s + 9));
            g.globalAlpha = 0.5;
            g.lineWidth = w;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x, y + len);
            g.stroke();
            g.globalAlpha = 0.85;
            disc(x, y + len, w * 1.15);
          }
        });
        g.restore();
      }
    });
    lay(c);
    const W = cv.width,
      H = cv.height,
      B = pen.box;
    if (!B) return;
    for (let i = 0; i < 9; i++) {
      const r = Math.min(W, H) * (0.018 + 0.02 * rnd(i + 3)),
        v = 0.05 + 0.07 * rnd(i + 11),
        p = (rnd(i + 21) + t * v) % 1,
        x = B.x + B.w * rnd(i + 31 + Math.floor(rnd(i + 21) + t * v) * 5),
        y = B.y - r * 3 + (B.h + r * 6) * p ** 1.4;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.beginPath();
      g.ellipse(x, y, r * 0.86, r * 1.1, 0, 0, 7);
      g.save();
      g.clip();
      g.fillStyle = 'rgba(150,190,215,.55)';
      g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
      g.translate(x, y);
      g.scale(1, -1);
      const k = 2.4;
      g.drawImage(c, x - r * k, y - r * k, r * k * 2, r * k * 2, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      g.restore();
      g.strokeStyle = 'rgba(235,248,255,.55)';
      g.lineWidth = r * 0.09;
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,.85)';
      disc(x - r * 0.32, y - r * 0.45, r * 0.16);
      g.restore();
    }
  },
  /* 海边：从海平面升起，水里有倒影 */
  sea(L, t, b, front, text) {
    const H = cv.height,
      W = cv.width,
      hz = H * 0.6,
      c = riseFrom(hz, L, t, front, text),
      s = Math.max(6, Math.round(H / 130)),
      k = 1.9;
    if (pen.box && pen.box.y + pen.box.h * 0.8 > hz) return;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = 0; y < H * 0.2; y += s) {
      const sy = hz - (y + s) * k - H * 0.03;
      if (sy < 0) break;
      g.globalAlpha = 0.5 * (1 - y / (H * 0.21));
      g.save();
      g.translate(Math.sin(y * 0.09 + t * 2.6) * (3 + y * 0.07), hz + H * 0.02 + y + s);
      g.scale(1, -1);
      g.drawImage(c, 0, sy, W, s * k, 0, 0, W, s + 0.7);
      g.restore();
    }
    g.restore();
  },
  /* 城市：楼顶的广告字，从楼后面升起来，底下有架子 */
  city(L, t, b, front, text) {
    const H = cv.height;
    riseFrom(H * 0.62, L, t, front, text, {
      back(I, W0, t_, X, Y, col, z) {
        const R = I.items.filter(o => o.w.t <= t_);
        if (!R.length) return;
        const x0 = X + Math.min(...R.map(o => o.x - o.q / 2)),
          x1 = X + Math.max(...R.map(o => o.x + o.q / 2)),
          low = o => o.y + z * (o.m || 1) * 0.46,
          b1 = Math.max(...R.map(low)),
          at = Math.min(...R.filter(o => low(o) > b1 - z * 0.3).map(o => o.w.t)),
          b0 = Math.max(...R.filter(o => o.w.t < at).map(low), -1e9),
          /* 多出一行时，架子往下挪一格 */
          y0 = Y + (b0 < -1e8 ? b1 : b0 + (b1 - b0) * out((t_ - at) / 0.25)),
          u = out((t_ - R[0].w.t) / 0.4),
          n = Math.max(2, Math.round((x1 - x0) / (z * 1.3)));
        g.save();
        g.translate(0, (1 - u) * H * 0.3);
        g.strokeStyle = '#0c0720';
        g.lineWidth = Math.max(4, z * 0.045);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y0);
        g.moveTo(x0, y0 + z * 0.24);
        g.lineTo(x1, y0 + z * 0.24);
        for (let i = 0; i <= n; i++) {
          const x = x0 + ((x1 - x0) * i) / n;
          g.moveTo(x, y0 - z * 0.3);
          g.lineTo(x, H);
          if (i < n) {
            g.moveTo(x, y0 + z * 0.24);
            g.lineTo(x + (x1 - x0) / n, y0);
          }
        }
        g.stroke();
        g.restore();
      }
    });
  },
  /* 花园：从花丛里长出来，花瓣从字前面飘过 */
  garden(L, t, b, front, text) {
    const W = cv.width,
      H = cv.height,
      M = Math.min(W, H);
    riseFrom(H * 0.84, L, t, front, text, { ms: 0.45 });
    const C = ['#e4476a', '#f7a8b8', '#f2b632', '#ffffff'];
    for (let i = 0; i < 16; i++) {
      const v = 0.05 + 0.05 * rnd(i + 4),
        p = (rnd(i) + t * v) % 1,
        x = ((rnd(i + 9) + t * 0.03 + Math.sin(t * 0.9 + i) * 0.02) % 1) * W;
      g.save();
      g.translate(x, p * H * 1.1 - H * 0.05);
      g.rotate(t * (0.6 + rnd(i + 2)) + i);
      g.scale(1, 0.55 + 0.4 * Math.sin(t * 2 + i));
      g.fillStyle = C[i % 4];
      g.beginPath();
      g.ellipse(0, 0, M * 0.013, M * 0.02, 0, 0, 7);
      g.fill();
      g.restore();
    }
  },
  /* 信纸：墨水渗进纸里，横线从字下面透出来 */
  paper(L, t, b, front, text) {
    const c = flat(L, t, front, text);
    lay(c, 0.35);
    lay(c, 1, 'multiply');
  },
  /* 星空：字从山后升起，唱过的词之间连成星座 */
  stars(L, t, b, front, text) {
    const H = cv.height,
      c = riseFrom(H * 0.93, L, t, front, text, {
        ms: 0.5,
        over(I, W0, t_, X, Y, col, z) {
          /* 只连最上面一行，线不从字中间穿过去 */
          const top = Math.min(...I.items.map(o => o.y)),
            R = I.items.filter(o => o.w.t + 0.35 <= t_ && o.y - top < z * 0.3),
            P = R.map((o, i) => [
              X + o.x + (rnd(i * 5 + 2) - 0.5) * o.q * 0.6,
              Y + o.y - z * (o.m || 1) * (0.6 + 0.16 * rnd(i * 3 + 1))
            ]);
          g.save();
          g.strokeStyle = g.fillStyle = '#ffd98f';
          g.lineWidth = Math.max(2, z * 0.014);
          g.globalAlpha *= 0.75;
          P.forEach((p, i) => {
            if (!i) return;
            const u = out((t_ - R[i].w.t - 0.35) / 0.3),
              q = P[i - 1];
            g.beginPath();
            g.moveTo(...q);
            g.lineTo(q[0] + (p[0] - q[0]) * u, q[1] + (p[1] - q[1]) * u);
            g.stroke();
          });
          P.forEach((p, i) => {
            const r = z * 0.03 * (1 + (i % 2 === b.i % 2 ? 0.7 * b.p : 0));
            g.beginPath();
            for (let k = 0; k < 8; k++) {
              const a = (k * Math.PI) / 4,
                d = k % 2 ? r * 0.7 : r * 2.4;
              g.lineTo(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d);
            }
            g.fill();
          });
          g.restore();
        }
      });
    castInk(c, '#9f8cff', 40, 0, 0, 0.22);
  },
  /* 霓虹：灯管挂在砖墙上，照亮后面的砖，刚亮起来会闪两下 */
  neon(L, t, b, front, text, col) {
    const w = L.W.filter(q => q.t <= t).pop(),
      a = w ? t - w.t : 1,
      fl = a < 0.05 ? 1 : a < 0.09 ? 0.45 : a < 0.14 ? 1 : a < 0.17 ? 0.6 : 1,
      c = flat(L, t, front, text),
      P = pen.spot;
    /* 吊着招牌的线，只吊最上面一行；画在墙上，不跟着发光 */
    if (P) {
      const top = Math.min(...P.items.map(o => o.y));
      g.save();
      g.translate(P.x + P.pos.x * cv.width, P.y + P.pos.y * cv.height);
      g.scale(P.pos.s, P.pos.s);
      g.strokeStyle = '#0d060f';
      g.lineWidth = Math.max(3, P.z * 0.022);
      g.beginPath();
      for (const o of P.items) {
        if (o.w.t > t || o.y - top > P.z * 0.4) continue;
        for (const d of o.q > P.z ? [-0.3, 0.3] : [0]) {
          g.moveTo(o.x + d * o.q, -cv.height);
          g.lineTo(o.x + d * o.q, o.y);
        }
      }
      g.stroke();
      g.restore();
    }
    castInk(c, '#000000', 12, 12, 18, 0.7);
    castInk(c, col, 90, 0, 0, 0.75 * fl);
    castInk(c, col, 38, 0, 0, 0.55 * fl);
    lay(c, 0.7 + 0.3 * fl);
  },
  /* 水墨：从山后的云雾里浮出来 */
  ink(L, t, b, front, text) {
    riseFrom(cv.height * 0.66, L, t, front, text, { ms: 0.5 });
  }
};
function inside(k, L, t, b, front, text, col) {
  if (!S.blend || !L) {
    front();
    text();
  } else BLEND[k](L, t, b, front, text, col);
}
