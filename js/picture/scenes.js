/* 十三种画面。每种写明：名字、字体、情绪（正数适合热闹的段落，负数适合安静的）、更适合哪些词；zh_ 只给中文歌自动用，own 只有人选了才用，dark 底色够深、滚动歌词不用再压暗，room 滚动歌词摆在哪一块，pair 是配好的一键花样。
   想加一种，照着写一个对象放进 SCENES 就会出现在界面里 */
const PAL = [
  ['#ff6b35', '#1d2a6d'],
  ['#f9c3d3', '#a80f2e'],
  ['#f4ede1', '#d63a1b'],
  ['#8fcbee', '#2b1d3a'],
  ['#0d5c46', '#ffc93c']
];
const grad = (y0, y1, ...c) => {
  const s = g.createLinearGradient(0, y0, 0, y1);
  c.forEach((x, i) => s.addColorStop(i / (c.length - 1), tint(x)));
  return s;
};
/* 纯色底和透明底上的字 */
function KEY_TEXT(L) {
  const W = cv.width,
    H = cv.height;
  return {
    id: 'key',
    k: 0,
    y: H * (L && L.tr ? 0.47 : 0.5),
    mw: W * 0.86,
    mh: H * (W > H ? 0.62 : 0.46),
    lh: 1.06,
    max: 300,
    kind: 'pop',
    col: '#ffffff',
    hi: '#ffd76a',
    tc: '#ffffff',
    ic: { a: '#ffd76a', b: '#ffffff', c: '#e4572e' }
  };
}
const SCENES = [
  {
    n: '撞色大字',
    ink: '#fff6ec' /* 这个背景的字色一直在变，片头用固定的 */,
    font: 0,
    mood: 1.0,
    en: /^(loud|crazy|bad|hot|power|fight\w*|never|crowd)$/,
    zh: /尖叫|疯狂|战斗|从不/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height,
        P_ = PAL[(L ? L.n : b.i >> 2) % PAL.length],
        V_ = L && S.lines[L.i] && S.lines[L.i].who != null ? S.who[S.lines[L.i].who] : null,
        [A, B] = V_ ? (L.n % 2 ? [shadeOf(V_.c, 0.9), shadeOf(V_.c, 0.4)] : [shadeOf(V_.c, 0.4), shadeOf(V_.c, 0.9)]) : P_,
        m = 0.04 * H;
      let ch = null,
        id = 0;
      if (L) {
        const C = [];
        let c = [];
        for (const w of L.W) {
          const ln = c.reduce((a, q) => a + q.w.length, 0);
          if (c.length && (c.length >= 3 || ln + w.w.length > (W > H ? 13 : 9))) {
            C.push(c);
            c = [];
          }
          c.push(w);
        }
        if (c.length) C.push(c);
        C.forEach((q, i) => {
          if (t >= q[0].t) {
            ch = q;
            id = i;
          }
        });
      }
      const f = i => W * (0.5 + [0.24, -0.2, 0.34, -0.32][((i % 4) + 4) % 4]),
        x = f(b.i - 1) + (f(b.i) - f(b.i - 1)) * out(b.d / 0.22),
        sl = H * 0.18;
      const f_ = L && fxOf(L, 'pop');
      const layer = (bg, fg) => {
        pen.accent = [fg, bg];
        g.fillStyle = bg;
        g.fillRect(0, 0, W, H);
        g.fillStyle = fg;
        if (L && f_.ly !== 'block')
          lyric(L, t, b, {
            k: 0,
            y: H * (L.tr ? 0.46 : 0.5),
            mw: W * 0.88,
            mh: H * (W > H ? 0.74 : 0.6),
            max: 430,
            kind: 'pop',
            col: fg,
            tc: fg,
            ty: H - m * 2.4,
            ac: [fg, bg],
            ic: { a: fg, b: bg, c: fg }
          });
        else if (!L)
          gapArt(t, b, { k: 0, y: H * 0.5, mw: W * 0.88, mh: H * 0.6, col: fg, ac: [fg, bg], ic: { a: fg, b: bg, c: fg } });
        else if (ch) {
          const m_ = L.m,
            wi = m_ && m_.mode === 'pop' ? ch.indexOf(L.W[m_.wi]) : -1,
            ih = wi >= 0 ? H * (W > H ? 0.27 : 0.14) : 0,
            mono = { a: fg, b: bg, c: fg },
            c = fit(
              '0|' + L.i + '|' + id,
              ch,
              0,
              W * (pen.big > 1 ? 0.9 : 0.86),
              H * (W > H ? 0.7 : 0.6) * (1 + (pen.big - 1) * 0.7) - ih,
              1.02,
              430 * pen.big
            ),
            y = H * 0.46 + ih / 2;
          if (m_ && m_.mode !== 'pop') flow(m_, t, L.end, mono, b);
          const l_ = Math.min(...c.items.map(o => o.x - o.q / 2)),
            r_ = Math.max(...c.items.map(o => o.x + o.q / 2)),
            ty = H - m * 2.4;
          spotAt(L, c, W / 2, y, 0, fg);
          withPos(L, W / 2, y, { x: l_, y: -c.h / 2, w: r_ - l_, h: L.tr ? ty - y + 30 + c.h / 2 : c.h }, () => {
            if (wi >= 0)
              popIcon(
                m_.id,
                clamp(W / 2 + c.items[wi].x, W * 0.15, W * 0.85),
                y - c.h / 2 - ih * 0.5,
                ih * 0.46,
                mono,
                t - m_.t,
                t,
                b
              );
            g.fillStyle = fg;
            words_(c, L, 0, t, W / 2, y, f_, () => fg);
            tr(L, ty, fg, W * 0.86);
          });
        } else
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.arc(W / 2, H / 2, (0.12 + 0.13 * i + 0.03 * b.p) * H, 0, 7);
            g.lineWidth = H * 0.045;
            g.strokeStyle = fg;
            g.stroke();
          }
      };
      layer(A, B);
      g.save();
      g.beginPath();
      g.moveTo(x + sl, 0);
      g.lineTo(W, 0);
      g.lineTo(W, H);
      g.lineTo(x - sl, H);
      g.closePath();
      g.clip();
      layer(B, A);
      g.restore();
    }
  },
  {
    n: '花砖相框',
    font: 1,
    mood: 0.3,
    en: /^(home|house|town|kitchen|friends?|family|together|party|laugh\w*)$/,
    zh: /家|朋友|小镇|一起|笑/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height,
        z = 120,
        nx = W / z,
        ny = H / z,
        bx = W > H ? 2 : 1,
        by = W > H ? 1 : W === H ? 2 : 3,
        C = ['#e2452f', '#f6e7cf', '#14595c', '#f0a92e'];
      g.fillStyle = '#f6e7cf';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          if (i >= bx && i < nx - bx && j >= by && j < ny - by) continue;
          const s = i * 31 + j * 17,
            k = Math.floor(rnd(s) * 4),
            c = Math.floor(rnd(s + 5) * 4),
            e = (c + 1 + Math.floor(rnd(s + 9) * 3)) % 4,
            on = (i + j + b.i) % 2 === 0;
          const r = Math.floor(b.i / 2 + ((i + j) % 2) / 2) + (on ? out(b.d / 0.25) - 1 : 0);
          g.save();
          g.translate((i + 0.5) * z, (j + 0.5) * z);
          g.fillStyle = C[c];
          g.fillRect(-z / 2 - 0.5, -z / 2 - 0.5, z + 1, z + 1);
          g.rotate((r * Math.PI) / 2);
          g.fillStyle = C[e];
          g.beginPath();
          if (k === 0) {
            g.moveTo(-z / 2, -z / 2);
            g.arc(-z / 2, -z / 2, z * 0.92, 0, Math.PI / 2);
            g.fill();
          } else if (k === 1) {
            g.arc(0, 0, z * 0.36, Math.PI * 0.5, Math.PI * 1.5);
            g.fill();
            g.beginPath();
            g.arc(z * 0.1, 0, z * 0.22, 0, 7);
            g.fill();
          } else if (k === 2) {
            for (let q = 0; q < 3; q++) g.fillRect(-z / 2 + (q * z) / 3, -z * 0.38, z / 6, z * 0.76);
          } else {
            for (const y of [-0.2, 0.2]) {
              g.beginPath();
              g.moveTo(-z * 0.4, y * z + z * 0.14);
              g.lineTo(0, y * z - z * 0.16);
              g.lineTo(z * 0.4, y * z + z * 0.14);
              g.closePath();
              g.fill();
            }
          }
          g.restore();
        }
      const px = bx * z,
        py = by * z;
      g.fillStyle = '#5a1024';
      g.fillRect(px, py, W - 2 * px, H - 2 * py);
      g.strokeStyle = '#f0a92e';
      g.lineWidth = 6;
      const q = 22 + 8 * b.p;
      g.strokeRect(px + q, py + q, W - 2 * px - 2 * q, H - 2 * py - 2 * q);
      const front = () => {};
      inside('tile', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 1,
          y: H / 2 - (L && L.tr ? 34 : 0),
          mw: (W - 2 * px) * 0.84,
          mh: (H - 2 * py) * 0.7,
          lh: 1.06,
          kind: 'turn',
          col: '#f6e7cf',
          hi: '#f0a92e',
          ty: H - py - 80,
          ic: { a: '#e2452f', b: '#f6e7cf', c: '#f0a92e' }
        })
      );
    }
  },
  {
    n: '黄昏公路',
    font: 2,
    mood: 0.1,
    ty: 0.34,
    en: /^(car|drive|driving|drove|road|highway|truck|wheel|ride|street|miles?|leave|leaving|gone|sunset|go)$/,
    zh: /车|公路|夕阳|离开|街|远方/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height,
        hz = H * 0.7,
        s = g.createLinearGradient(0, 0, 0, hz);
      s.addColorStop(0, tint('#1f3354'));
      s.addColorStop(0.55, tint('#b8536a'));
      s.addColorStop(1, tint('#ffbf74'));
      g.fillStyle = s;
      g.fillRect(0, 0, W, hz);
      for (let i = 0; i < 50; i++) {
        g.globalAlpha = 0.25 + 0.6 * rnd(i + 3) * (i % 2 === b.i % 2 ? 0.5 + b.p * 0.5 : 0.5);
        g.fillStyle = '#fff3d6';
        g.beginPath();
        g.arc(rnd(i) * W, rnd(i + 80) * hz * 0.4, 1.5 + 2.5 * rnd(i + 40), 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#ffe2a0';
      g.beginPath();
      g.arc(W / 2, hz, H * (0.12 + 0.008 * b.p), Math.PI, 0);
      g.fill();
      const hill = (c, a, f, o) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(0, hz + 2);
        for (let x = 0; x <= W; x += 24)
          g.lineTo(x, hz - a * H * (0.5 + 0.5 * Math.sin((x / W) * f + o)) * (0.35 + 0.65 * Math.abs(x / W - 0.5) * 2));
        g.lineTo(W, hz + 2);
        g.fill();
      };
      const front = () => {
        hill('#7c3552', 0.16, 7, 1);
        hill('#43213f', 0.09, 11, 3);
        g.fillStyle = '#24172b';
        g.fillRect(0, hz, W, H - hz);
        g.fillStyle = '#3b2a3d';
        g.beginPath();
        g.moveTo(W / 2 - 8, hz);
        g.lineTo(W / 2 + 8, hz);
        g.lineTo(W / 2 + W * 0.42, H);
        g.lineTo(W / 2 - W * 0.42, H);
        g.fill();
        const y = q => hz + (H - hz) / q;
        g.fillStyle = '#ffd58a';
        const ph = b.x % 1;
        for (let i = 0; i < 14; i++) {
          const q = 1 + (i - ph) * 0.7,
            r = q + 0.3;
          if (q < 0.6) continue;
          const y1 = y(Math.max(q, 0.7)),
            y2 = y(r),
            w1 = (W * 0.012) / Math.max(q, 0.7),
            w2 = (W * 0.012) / r;
          g.beginPath();
          g.moveTo(W / 2 - w1, y1);
          g.lineTo(W / 2 + w1, y1);
          g.lineTo(W / 2 + w2, y2);
          g.lineTo(W / 2 - w2, y2);
          g.fill();
        }
        const p2 = (b.x / 2) % 1;
        for (let i = 9; i >= 0; i--) {
          const q = 1 + (i - p2) * 1.3;
          if (q < 0.75) continue;
          for (const d of [-1, 1]) {
            const x = W / 2 + (d * W * 0.5) / q,
              yb = y(q),
              h = (H * 0.5) / q;
            g.strokeStyle = '#170e1d';
            g.lineWidth = Math.max(2, 16 / q);
            g.beginPath();
            g.moveTo(x, yb);
            g.lineTo(x, yb - h);
            g.lineTo(x - (d * W * 0.06) / q, yb - h);
            g.stroke();
            g.globalAlpha = 0.65 + 0.35 * b.p;
            g.fillStyle = '#fff0b8';
            g.beginPath();
            g.arc(x - (d * W * 0.06) / q, yb - h + 8 / q, 20 / q, 0, 7);
            g.fill();
            g.globalAlpha = 1;
          }
        }
      };
      const r = Math.min(W, H) * 0.15;
      inside('road', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 2,
          y: H * (W > H ? 0.27 : 0.32),
          mw: W * 0.84,
          mh: H * (W > H ? 0.37 : 0.4),
          lh: 0.98,
          kind: 'rise',
          col: '#fff6e3',
          tc: '#ffe2a0',
          spot: [
            [W * 0.14, H * 0.8, r],
            [W * 0.86, H * 0.8, r]
          ],
          ic: { a: '#ff8f5e', b: '#ffe2a0', c: '#7c3552' }
        })
      );
    }
  },
  {
    n: '舞会灯球',
    font: 3,
    mood: 0.7,
    ty: 0.64,
    en: /^(danc\w*|disco|ballroom|dress|dj|floor|club|slow|music|song)$/,
    zh: /舞|音乐|歌/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height,
        r = Math.min(W, H) * 0.17,
        cx = W / 2,
        cy = r * 1.35;
      g.fillStyle = '#0c2b2e';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#123c3f';
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(W * 1.1, H);
      g.lineTo(-W * 0.1, H);
      g.fill();
      const D = ['#ffd9a0', '#ff9d8a', '#bfe8e0'];
      for (let i = 0; i < 120; i++) {
        const a = rnd(i) * 6.283 + b.x * 0.09,
          q = 0.18 + rnd(i + 50) * 0.95,
          x = cx + Math.cos(a) * q * W * 0.62,
          y = cy + Math.sin(a) * q * H * 0.95;
        if (y < 0) continue;
        const on = i % 2 === b.i % 2;
        g.globalAlpha = (on ? 0.22 + 0.5 * b.p : 0.16) * (1 - 0.3 * q);
        g.fillStyle = D[i % 3];
        g.beginPath();
        g.ellipse(x, y, 16 + 26 * q, (16 + 26 * q) * 0.6, a, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      g.strokeStyle = '#bfe8e0';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(cx, 0);
      g.lineTo(cx, cy);
      g.stroke();
      g.fillStyle = '#071c1e';
      g.beginPath();
      g.arc(cx, cy, r, 0, 7);
      g.fill();
      for (let j = 0; j < 9; j++) {
        const la = ((j + 0.5) / 9) * Math.PI - Math.PI / 2,
          rr = Math.cos(la) * r,
          n = 16;
        for (let i = 0; i < n; i++) {
          const lo = ((i / n + b.x * 0.03) % 1) * Math.PI - Math.PI / 2,
            v = rnd(i * 7 + j * 13 + b.i);
          g.globalAlpha = 0.25 + 0.75 * (v > 0.72 ? 0.5 + 0.5 * b.p : v * 0.6);
          g.fillStyle = v > 0.72 ? '#fff6e0' : D[(i + j) % 3];
          const w = ((Math.cos(lo) * rr * Math.PI) / n) * 0.84;
          g.fillRect(
            cx + Math.sin(lo) * rr - w / 2,
            cy + Math.sin(la) * r - r * 0.09 * Math.max(0.35, Math.cos(la)),
            w,
            r * 0.18 * Math.max(0.35, Math.cos(la))
          );
        }
      }
      g.globalAlpha = 1;
      const q = W > H ? H * 0.15 : W * 0.13;
      const front = () => {};
      inside('disco', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 3,
          y: H * (W > H ? 0.67 : 0.58),
          mw: W * 0.84,
          mh: H * (W > H ? 0.4 : 0.42),
          lh: 1.04,
          max: 280,
          kind: 'ghost',
          col: '#fff1d6',
          tc: '#ffb9a6',
          spot: [
            [W * (W > H ? 0.2 : 0.15), H * 0.21, q],
            [W * (W > H ? 0.8 : 0.85), H * 0.21, q]
          ],
          ic: { a: '#ff9d8a', b: '#fff1d6', c: '#2b6b6b' }
        })
      );
    }
  },
  {
    n: '雨夜窗边',
    font: 3,
    mood: -0.9,
    en: /^(rain\w*|storm\w*|cry\w*|cried|tears?|alone|lonely|sad|blue|miss\w*|cold|sorry|regret\w*|grey|gray)$/,
    zh: /雨|哭|泪|孤独|想念|后悔|遗憾|冷/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height;
      g.fillStyle = grad(0, H, '#15233c', '#2c4a66', '#4d6d80');
      g.fillRect(0, 0, W, H);
      const C = ['#ffc27a', '#ff8d6b', '#9fd3e6', '#ffe3b0'];
      for (let i = 0; i < 26; i++) {
        const r = H * (0.03 + 0.06 * rnd(i + 2));
        g.globalAlpha = 0.16 + 0.2 * rnd(i + 9) + (i % 3 === b.i % 3 ? 0.22 * b.p : 0);
        g.fillStyle = C[i % 4];
        disc(rnd(i) * W, H * (0.45 + 0.45 * rnd(i + 30)), r);
      }
      g.globalAlpha = 1;
      g.lineCap = 'round';
      for (let i = 0; i < 70; i++) {
        const v = 0.5 + 0.5 * rnd(i + 4),
          p = (rnd(i + 8) + t * v * 0.9) % 1,
          x = rnd(i) * W,
          y = p * H * 1.1;
        g.strokeStyle = 'rgba(200,225,240,' + (0.12 + 0.25 * v) + ')';
        g.lineWidth = 1.5 + 2 * v;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - 6, y + 34 * v);
        g.stroke();
      }
      for (let i = 0; i < 34; i++) {
        const x = rnd(i + 100) * W,
          sl = (rnd(i + 120) + t * (0.02 + 0.05 * rnd(i + 140))) % 1,
          y = sl * H,
          r = 5 + 9 * rnd(i + 160);
        g.fillStyle = 'rgba(215,235,245,.4)';
        disc(x, y, r);
        g.fillStyle = 'rgba(215,235,245,.12)';
        g.fillRect(x - r * 0.35, y - r * 9, r * 0.7, r * 9);
      }
      g.fillStyle = '#0f1826';
      const f = Math.min(W, H) * 0.028;
      g.fillRect(0, 0, W, f);
      g.fillRect(0, 0, f, H);
      g.fillRect(W - f, 0, f, H);
      g.fillRect(0, H - f * 2.4, W, f * 2.4);
      g.fillStyle = '#1d2b40';
      g.fillRect(0, H - f * 2.4, W, 6);
      const front = () => {};
      inside('rain', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 3,
          y: H * 0.44,
          mw: W * 0.8,
          mh: H * (W > H ? 0.62 : 0.5),
          lh: 1.06,
          max: 250,
          kind: 'rise',
          col: '#f2f7fa',
          tc: '#ffd9a0',
          ic: { a: '#8fc4dc', b: '#f2f7fa', c: '#ffc27a' }
        })
      );
    }
  },
  {
    n: '海边',
    font: 1,
    mood: 0,
    en: /^(ocean|sea|waves?|beach|sand|shore|summer|sun|water|swim\w*|island|blue|august|july|tide|sail\w*|free)$/,
    zh: /海|浪|沙滩|夏|阳光|岛|自由/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height,
        hz = H * 0.6;
      g.fillStyle = grad(0, hz, '#59c1d6', '#bfe9e2', '#fff0c9');
      g.fillRect(0, 0, W, hz + H * 0.04);
      g.fillStyle = '#fffbe8';
      disc(W * 0.8, H * 0.17, Math.min(W, H) * (0.075 + 0.006 * b.p));
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i++) {
        const x = (((rnd(i + 3) + t * 0.008 * (i + 1)) % 1.3) - 0.15) * W,
          y = H * (0.08 + 0.1 * i),
          r = H * 0.035;
        g.globalAlpha = 0.75;
        disc(x, y, r);
        disc(x + r * 1.1, y - r * 0.4, r * 1.25);
        disc(x + r * 2.4, y, r);
        g.fillRect(x, y, r * 2.4, r);
      }
      g.globalAlpha = 1;
      const front = () => {
        ['#2f9db5', '#2387a3', '#17708e'].forEach((c, j) => {
          g.fillStyle = c;
          g.beginPath();
          const y0 = hz + j * H * 0.075;
          g.moveTo(0, H);
          for (let x = 0; x <= W + 20; x += 20)
            g.lineTo(
              x,
              y0 +
                Math.sin((x / W) * (14 - 3 * j) + t * (1.1 - 0.2 * j) + j * 2) * H * (0.012 + 0.004 * j) +
                Math.sin(b.x * Math.PI + j) * H * 0.006
            );
          g.lineTo(W, H);
          g.fill();
        });
        const s = H * (0.84 + 0.02 * Math.sin((b.x * Math.PI) / 2));
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(0, H);
        for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, s - 12 + Math.sin((x / W) * 11 + t) * 14);
        g.lineTo(W, H);
        g.fill();
        g.fillStyle = '#f4d59a';
        g.beginPath();
        g.moveTo(0, H);
        for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, s + 10 + Math.sin((x / W) * 11 + t) * 14);
        g.lineTo(W, H);
        g.fill();
      };
      const r = Math.min(W, H) * 0.1;
      inside('sea', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 1,
          y: H * 0.3,
          mw: W * 0.82,
          mh: H * (W > H ? 0.42 : 0.4),
          max: 270,
          kind: 'turn',
          col: '#0d4a63',
          tc: '#0d4a63',
          spot: [
            [W * 0.16, H * 0.83, r],
            [W * 0.84, H * 0.83, r]
          ],
          ic: { a: '#f2603f', b: '#fffbe8', c: '#0d4a63' }
        })
      );
    }
  },
  {
    n: '城市夜景',
    font: 0,
    mood: 0.5,
    ty: 0.36,
    en: /^(city|cities|town|street\w*|lights?|building\w*|downtown|rooftop|night|midnight|taxi|cab|bar|apartment|neon|sidewalk|crowd\w*|new|york|london|paris)$/,
    zh: /城市|街|灯|午夜|高楼|人群|屋顶/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height;
      g.fillStyle = grad(0, H, '#1a1440', '#4a2360', '#c2476b');
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffd9b8';
      disc(W * 0.94, H * 0.075, Math.min(W, H) * 0.045);
      g.fillStyle = '#22174a';
      disc(W * 0.94 + Math.min(W, H) * 0.02, H * 0.075 - Math.min(W, H) * 0.009, Math.min(W, H) * 0.039);
      const rows = [
          [0.1, '#3a2160', 0.72, 0.22],
          [0.075, '#1b1236', 0.8, 0.28]
        ],
        block = ([w, c, y, v], j) => {
          const n = Math.ceil(1 / w) + 2,
            dx = (t * 0.006 * (j + 1)) % w,
            k0 = Math.floor((t * 0.006 * (j + 1)) / w);
          for (let i = -1; i < n; i++) {
            const s = (i + k0) * (j ? 7 : 13) + j * 50,
              x = (i * w - dx) * W,
              h = H * (1 - y + v * rnd(s)),
              ww = w * W * 0.94;
            g.fillStyle = c;
            g.fillRect(x, H - h, ww, h);
            if (rnd(s + 3) > 0.6) g.fillRect(x + ww * 0.46, H - h - H * 0.05, ww * 0.06, H * 0.05);
            const cols = Math.max(3, Math.round(ww / (Math.min(W, H) * 0.036))),
              cw = ww / cols,
              rows = Math.floor(h / (cw * 1.35));
            for (let r = 0; r < rows; r++)
              for (let q = 0; q < cols; q++) {
                const u = rnd(s * 31 + r * 7 + q * 3 + Math.floor((b.i + q + r) / 4) * 0.37);
                if (u < 0.6) continue;
                g.fillStyle = u > 0.9 ? '#fff1c4' : j ? '#ffb25e' : '#a85a8a';
                g.globalAlpha = u > 0.9 ? 0.65 + 0.35 * b.p : 0.8;
                g.fillRect(x + q * cw + cw * 0.24, H - h + r * cw * 1.35 + cw * 0.4, cw * 0.5, cw * 0.7);
              }
            g.globalAlpha = 1;
          }
        };
      if (S.blend && L) block(rows[0], 0);
      const front = () => {
        if (!(S.blend && L)) block(rows[0], 0);
        block(rows[1], 1);
      };
      inside('city', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 0,
          y: H * (S.blend ? 0.29 : W > H ? 0.34 : 0.32),
          mw: W * 0.84,
          mh: H * (S.blend ? 0.38 : W > H ? 0.48 : 0.42),
          max: 230,
          kind: 'pop',
          col: '#fff4e4',
          hi: '#ffcf5c',
          tc: '#ffe6cf',
          halo: '#1a1236',
          ic: { a: '#ffcf5c', b: '#ff7a8a', c: '#1b1236' }
        })
      );
    }
  },
  {
    n: '花园',
    font: 2,
    mood: 0.1,
    ty: 0.4,
    en: /^(flowers?|roses?|garden|morning|sunny|day|spring|bloom\w*|grow\w*|green|grass|sweet|beautiful|pretty|love|lover|kiss\w*|honey|butterfl\w+|june|may|april)$/,
    zh: /花|春|草|清晨|早晨|美丽|甜|吻|爱/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height;
      g.fillStyle = '#fbe3d6';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#f7cbbd';
      disc(W / 2, H * 0.98, W * (W > H ? 0.4 : 0.75));
      const front = () => {
        const C = ['#e4476a', '#f08a3c', '#7d5ab8', '#f2b632', '#d9365a'],
          n = W > H ? 15 : 9;
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) / n) * W + (rnd(i) - 0.5) * W * 0.03,
            h = H * ((W > H ? 0.13 : 0.1) + 0.13 * Math.abs((i + 0.5) / n - 0.5) * 2 + 0.07 * rnd(i + 5)),
            sw = Math.sin(t * 1.3 + i) * 0.05 + ((i + b.i) % 2 ? 1 : -1) * 0.025 * b.p,
            r = Math.min(W, H) * (0.05 + 0.025 * rnd(i + 9)) * (1 + ((i + b.i) % 3 === 0 ? 0.16 * b.p : 0));
          g.save();
          g.translate(x, H);
          g.rotate(sw);
          g.strokeStyle = '#3f7d4e';
          g.lineWidth = 9;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(0, 20);
          g.quadraticCurveTo(12, -h * 0.5, 0, -h);
          g.stroke();
          g.fillStyle = '#4f9560';
          for (const d of [-1, 1]) {
            g.beginPath();
            g.ellipse(d * r * 0.5, -h * (0.38 + 0.1 * d), r * 0.55, r * 0.2, d * -0.6, 0, 7);
            g.fill();
          }
          g.translate(0, -h);
          const p = 5 + (i % 3);
          g.fillStyle = C[i % 5];
          for (let q = 0; q < p; q++) {
            g.save();
            g.rotate((q / p) * 6.283 + t * 0.1);
            g.beginPath();
            g.ellipse(0, -r * 0.62, r * 0.36, r * 0.56, 0, 0, 7);
            g.fill();
            g.restore();
          }
          g.fillStyle = i % 5 === 3 ? '#a33b1f' : '#ffe08a';
          disc(0, 0, r * 0.32);
          g.restore();
        }
      };
      inside('garden', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 2,
          y: H * (W > H ? 0.35 : 0.38),
          mw: W * 0.84,
          mh: H * (W > H ? 0.52 : 0.44),
          lh: 0.98,
          max: 290,
          kind: 'rise',
          col: '#6b1f3a',
          hi: '#e4476a',
          tc: '#8a4a3a',
          ic: { a: '#e4476a', b: '#ffd27a', c: '#6b1f3a' }
        })
      );
    }
  },
  {
    n: '手写信纸',
    font: 2,
    mood: -0.6,
    ty: 0.45,
    en: /^(letters?|write|wrote|writing|written|words?|story|page|pages|book|school|class|dear|said|say|tell|told|remember\w*|name|advice|note|paper|think|thought|know|knew|wish\w*|should)$/,
    zh: /信|写|说|故事|书|学校|记得|告诉|名字|建议|知道|应该/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height;
      g.fillStyle = '#8c5a3c';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#7d4e33';
      for (let i = 0; i < 9; i++) g.fillRect(0, H * (i / 9) + Math.sin(i) * 6, W, 5);
      const m = Math.min(W, H) * 0.055;
      g.save();
      g.translate(W / 2, H / 2);
      g.rotate(-0.012 + 0.004 * Math.sin((b.x * Math.PI) / 2));
      g.translate(-W / 2, -H / 2);
      g.fillStyle = '#00000030';
      g.fillRect(m + 12, m + 16, W - 2 * m, H - 2 * m);
      g.fillStyle = '#fdf6e4';
      g.fillRect(m, m, W - 2 * m, H - 2 * m);
      g.fillStyle = '#b9d3e4';
      const ls = Math.min(W, H) * 0.082;
      for (let y = m + ls * 1.5; y < H - m - 10; y += ls) g.fillRect(m, y, W - 2 * m, 3);
      g.fillStyle = '#ee8f8f';
      g.fillRect(m + ls * 1.35, m, 4, H - 2 * m);
      g.fillStyle = '#8c5a3c';
      for (let i = 0; i < 3; i++) disc(m + ls * 0.62, H * (0.2 + 0.3 * i), ls * 0.2);
      const r = Math.min(W, H) * 0.1;
      const front = () => {};
      inside('paper', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 2,
          y: H * 0.47,
          mw: W * (W > H ? 0.7 : 0.68),
          mh: H * (W > H ? 0.66 : 0.55),
          lh: 1,
          max: 260,
          kind: 'ink',
          col: '#27376b',
          hi: '#c23a4b',
          tc: '#8a6a58',
          ic: { a: '#c23a4b', b: '#f6c453', c: '#27376b' }
        })
      );
      g.restore();
    }
  },
  {
    n: '星空',
    font: 3,
    mood: -0.5,
    en: /^(stars?|sky|moon\w*|night|dream\w*|heaven|universe|space|wish\w*|forever|always|infinit\w*|angels?|sleep\w*|gone|time|fly\w*)$/,
    zh: /星|月|夜空|梦|宇宙|永远|天堂|许愿/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height,
        M = Math.min(W, H);
      g.fillStyle = grad(0, H, '#0b1033', '#222260', '#5a3d86');
      g.fillRect(0, 0, W, H);
      g.save();
      g.translate(W / 2, H * 1.15);
      g.rotate(t * 0.012);
      for (let i = 0; i < 230; i++) {
        const a = rnd(i) * 6.283,
          q = Math.sqrt(rnd(i + 300)) * Math.hypot(W / 2, H * 1.2),
          r = 1.2 + 2.6 * rnd(i + 600) ** 3 + (i % 5 === b.i % 5 ? 1.8 * b.p : 0);
        g.globalAlpha = 0.35 + 0.65 * rnd(i + 900);
        g.fillStyle = i % 7 ? '#ffffff' : '#ffd98f';
        disc(Math.cos(a) * q, Math.sin(a) * q, r);
      }
      g.restore();
      g.globalAlpha = 1;
      const k = Math.floor(b.i / 8),
        p = (b.x / 8) % 1,
        n = 6,
        P = Array.from({ length: n }, (_, i) => [
          W * (0.1 + (0.8 * (i + 0.5)) / n + (rnd(k * 9 + i) - 0.5) * 0.07),
          H * (0.1 + 0.17 * rnd(k * 5 + i + 20))
        ]);
      g.strokeStyle = '#ffd98f';
      g.lineWidth = 2.5;
      g.globalAlpha = 0.6 * Math.sin(p * Math.PI) ** 0.5;
      g.beginPath();
      P.forEach((q, i) => {
        const u = clamp(p * 2.2 * (n - 1) - i + 1);
        if (!i) g.moveTo(...q);
        else if (u > 0) {
          const o = P[i - 1];
          g.lineTo(o[0] + (q[0] - o[0]) * u, o[1] + (q[1] - o[1]) * u);
        }
      });
      g.stroke();
      g.fillStyle = '#ffd98f';
      P.forEach(q => disc(q[0], q[1], 6));
      g.globalAlpha = 1;
      const s = (t * 0.23) % 1;
      if (s < 0.16) {
        const u = s / 0.16,
          x = W * (0.85 - 0.5 * u + 0.1 * rnd(Math.floor(t * 0.23))),
          y = H * (0.05 + 0.3 * u);
        g.strokeStyle = '#ffffff';
        g.globalAlpha = 1 - u;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + M * 0.16, y - M * 0.1);
        g.stroke();
        g.globalAlpha = 1;
      }
      const front = () => {
        g.fillStyle = '#0a0c26';
        g.beginPath();
        g.moveTo(0, H);
        for (let x = 0; x <= W + 30; x += 30) g.lineTo(x, H * 0.93 - Math.abs(Math.sin((x / W) * 9 + 1)) * H * 0.05);
        g.lineTo(W, H);
        g.fill();
      };
      inside('stars', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 3,
          y: H * 0.57,
          mw: W * 0.82,
          mh: H * (W > H ? 0.5 : 0.46),
          lh: 1.05,
          max: 260,
          kind: 'ghost',
          col: '#fff8ea',
          tc: '#ffd98f',
          ic: { a: '#ffd98f', b: '#fff8ea', c: '#8f7bd0' }
        })
      );
    }
  },
  {
    n: '霓虹招牌',
    font: 1,
    mood: 1.1,
    en: /^(neon|club|bar|party|parties|show|stage|famous|star|fever|tonight|bright|electric|glow\w*|cool|baby|drunk|wild|money|dance)$/,
    zh: /霓虹|派对|舞台|今晚|酒|狂欢|发光/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height,
        M = Math.min(W, H),
        bw = M * 0.16,
        bh = M * 0.066;
      g.fillStyle = '#1c0f1f';
      g.fillRect(0, 0, W, H);
      for (let j = 0, y = 0; y < H; j++, y += bh)
        for (let x = (-(j % 2) * bw) / 2, i = 0; x < W; x += bw, i++) {
          const v = rnd(i * 13 + j * 7);
          g.fillStyle = v > 0.66 ? '#38203a' : v > 0.33 ? '#301a33' : '#2a172e';
          g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        }
      const A = ['#ff4f8b', '#38e0d0', '#ffd84a'],
        c1 = A[(b.i >> 3) % 3],
        c2 = A[((b.i >> 3) + 1) % 3],
        m = M * 0.07,
        fl = 0.72 + 0.28 * b.p,
        tube = (c, w, fn) => {
          g.strokeStyle = c;
          for (const [k, a] of [
            [5, 0.1],
            [3, 0.18],
            [1, 1]
          ]) {
            g.globalAlpha = a * fl;
            g.lineWidth = w * k;
            fn();
            g.stroke();
          }
          g.globalAlpha = fl;
          g.strokeStyle = '#ffffff';
          g.lineWidth = w * 0.3;
          fn();
          g.stroke();
          g.globalAlpha = 1;
        };
      g.lineJoin = 'round';
      tube(c1, 9, () => {
        g.beginPath();
        g.roundRect(m, m, W - 2 * m, H - 2 * m, M * 0.08);
      });
      const d = M * 0.03,
        n = Math.round((W - 2 * m) / (M * 0.075));
      for (let i = 0; i < n; i++)
        for (const y of [m + M * 0.055, H - m - M * 0.055]) {
          const on = (i + b.i) % 2 === 0;
          g.fillStyle = on ? '#ffe9a8' : '#6b4a3a';
          if (on) {
            g.globalAlpha = 0.25 * fl;
            disc(m + M * 0.09 + (i * (W - 2 * m - M * 0.18)) / (n - 1), y, d * 0.95);
          }
          g.globalAlpha = 1;
          disc(m + M * 0.09 + (i * (W - 2 * m - M * 0.18)) / (n - 1), y, d * 0.36);
        }
      const front = () => {};
      inside(
        'neon',
        L,
        t,
        b,
        front,
        () =>
          lyric(L, t, b, {
            k: 1,
            y: H * (L && L.tr ? 0.46 : 0.5),
            mw: W * 0.76,
            mh: H * (W > H ? 0.52 : 0.5),
            lh: 1.06,
            max: 270,
            kind: 'pop',
            col: '#fff3f7',
            hi: c2,
            tc: c2,
            ty: H - m - M * 0.15,
            ic: { a: c2, b: '#fff3f7', c: c1 }
          }),
        c2
      );
    }
  },
  {
    n: '水墨山水',
    font: 3,
    zh_: true,
    mood: -0.3,
    en: /^$/,
    zh: /山|水|江|河|云|雾|风|月|雁|舟|船|天涯|故乡|人间|江湖|青|烟|岁月|千里/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height,
        M = Math.min(W, H);
      g.fillStyle = grad(0, H, '#f3ecdc', '#ece3d0', '#ddd2bb');
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#c1272d';
      g.globalAlpha = 0.88;
      disc(W * (W > H ? 0.83 : 0.76), H * 0.15, M * (0.062 + 0.004 * b.p));
      g.globalAlpha = 1;
      /* 飞过去的几只雁 */
      g.strokeStyle = '#4a4a4c';
      g.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const x = (((t * 0.012 + i * 0.022) % 1.2) - 0.1) * W,
          y = H * (0.13 + 0.013 * Math.abs(i - 2)) + Math.sin(t + i) * 4,
          f = M * 0.011 * (0.5 + 0.5 * Math.sin(t * 5 + i));
        g.lineWidth = M * 0.003;
        g.beginPath();
        g.moveTo(x - M * 0.016, y - f);
        g.quadraticCurveTo(x - M * 0.006, y - f * 0.8, x, y);
        g.quadraticCurveTo(x + M * 0.006, y - f * 0.8, x + M * 0.016, y - f);
        g.stroke();
      }
      const ridge = (y, h, f, o, c0, c1) => {
          g.fillStyle = grad(H * (y - h), H * (y + 0.1), c0, c1);
          g.beginPath();
          g.moveTo(0, H);
          for (let i = 0; i <= 90; i++) {
            const u = i / 90 + t * 0.0012 * f;
            g.lineTo(
              (i / 90) * W,
              H *
                (y -
                  h *
                    (0.42 +
                      0.3 * Math.sin(u * f + o) +
                      0.2 * Math.sin(u * f * 2.3 + o * 2) +
                      0.08 * Math.sin(u * f * 6.1 + o * 3) +
                      0.03 * rnd(Math.floor(u * 90) + o)))
            );
          }
          g.lineTo(W, H);
          g.fill();
        },
        mist = (y, a, d) => {
          const s = g.createLinearGradient(0, H * (y - 0.07), 0, H * (y + 0.07));
          s.addColorStop(0, 'rgba(240,232,214,0)');
          s.addColorStop(0.5, `rgba(240,232,214,${a})`);
          s.addColorStop(1, 'rgba(240,232,214,0)');
          g.fillStyle = s;
          g.save();
          g.translate(Math.sin(t * 0.13 + d) * W * 0.03, 0);
          g.fillRect(-W * 0.1, H * (y - 0.07), W * 1.2, H * 0.14);
          g.restore();
        };
      ridge(0.66, 0.2, 5, 1, '#b9b6ab', '#ded5c2');
      mist(0.66, 0.9, 0);
      const front = () => {
        ridge(0.78, 0.17, 7, 4, '#7d7f7c', '#c9c1b0');
        mist(0.77, 0.85, 2);
        ridge(0.9, 0.17, 9, 2.4, '#3a3d3f', '#85837b');
        mist(0.92, 0.6, 4);
        g.fillStyle = '#26282a';
        const x = W * (0.2 + 0.03 * Math.sin(t * 0.1)),
          y = H * 0.945 + Math.sin(t * 0.8) * 3,
          r = M * 0.045;
        g.beginPath();
        g.moveTo(x - r, y);
        g.quadraticCurveTo(x, y + r * 0.42, x + r, y);
        g.quadraticCurveTo(x, y + r * 0.16, x - r, y);
        g.fill();
        g.fillRect(x - r * 0.1, y - r * 0.42, r * 0.09, r * 0.5);
        disc(x - r * 0.06, y - r * 0.46, r * 0.11);
      };
      inside('ink', L, t, b, front, () =>
        lyric(L, t, b, {
          k: 3,
          y: H * (W > H ? 0.38 : 0.36),
          mw: W * 0.76,
          mh: H * (W > H ? 0.46 : 0.42),
          lh: 1.08,
          max: 270,
          kind: 'strokes',
          col: '#1f2123',
          hi: '#a81f24',
          tc: '#5a5750',
          ic: { a: '#c1272d', b: '#f3ecdc', c: '#1f2123' }
        })
      );
    }
  },
  {
    n: '竖格信笺',
    font: 3,
    zh_: true,
    pair: 'mail',
    mood: -0.7,
    en: /^$/,
    zh: /信|写|笺|墨|字|说|告诉|记得|想念|思念|从前|当年|书|收信|寄|故人/g,
    draw: function (L, t, b) {
      const W = cv.width,
        H = cv.height,
        G = letterGrid();
      g.fillStyle = '#e9dcc0';
      g.fillRect(0, 0, W, H);
      g.fillStyle = grad(0, H, '#fbf5e6', '#f6edd8', '#efe3c9');
      g.fillRect(W * 0.02, H * 0.025, W * 0.96, H * 0.95);
      g.fillStyle = '#d9c8a4';
      for (let i = 0; i < 70; i++) {
        g.globalAlpha = 0.25 * rnd(i + 7);
        disc(rnd(i) * W, rnd(i + 90) * H, 2 + 4 * rnd(i + 180));
      }
      g.globalAlpha = 0.72;
      g.strokeStyle = '#c0392b';
      g.lineWidth = 6;
      g.strokeRect(G.x0 - 14, G.y0 - 14, G.w + 28, G.h + 28);
      g.lineWidth = 2;
      g.strokeRect(G.x0, G.y0, G.w, G.h);
      g.beginPath();
      for (let i = 1; i < G.n; i++) {
        g.moveTo(G.x0 + i * G.cw, G.y0);
        g.lineTo(G.x0 + i * G.cw, G.y0 + G.h);
      }
      g.stroke();
      g.globalAlpha = 1;
      const q = {
        k: 3,
        y: H * 0.5,
        mw: G.w * 0.9,
        mh: G.h * 0.8,
        lh: 1.1,
        max: 250,
        kind: 'strokes',
        col: '#22201f',
        hi: '#a81f24',
        tc: '#7a5a48',
        ic: { a: '#c0392b', b: '#f6edd8', c: '#22201f' }
      };
      if (L && writeLetter(L, t, G, q)) return;
      inside(
        'paper',
        L,
        t,
        b,
        () => {},
        () => lyric(L, t, b, q)
      );
    }
  },
  ...[
    ['纯黑底', '#000000'],
    ['绿幕', '#00b140']
  ].map(([n, key]) => ({
    /* 给剪辑软件叠加用：底是一整块纯色，不会被自动选中 */
    n,
    key,
    font: 0,
    ink: '#ffffff',
    draw(L, t, b) {
      const W = cv.width,
        H = cv.height;
      flood(key);
      lyric(L, t, b, KEY_TEXT(L));
    }
  })),
  {
    /* 安静的底：深色上几团很柔的光慢慢飘。给滚动歌词和底部字幕用 */
    n: '柔光',
    own: true,
    dark: true,
    font: 1,
    draw(L, t, b) {
      const W = cv.width,
        H = cv.height,
        M = Math.max(W, H);
      g.fillStyle = grad(0, H, '#1a1c2e', '#12131f');
      g.fillRect(0, 0, W, H);
      [
        ['#5b4a9c', 0.22, 0.3, 0.62, 0.11],
        ['#2d6a8f', 0.8, 0.62, 0.58, 0.083],
        ['#9c5270', 0.62, 0.14, 0.44, 0.067]
      ].forEach(([c, x, y, r, v], i) => {
        const X = W * (x + 0.09 * Math.sin(t * v * 2 + i * 2)),
          Y = H * (y + 0.1 * Math.cos(t * v * 1.6 + i)),
          R = M * r * (1 + 0.02 * b.p),
          q = g.createRadialGradient(X, Y, 0, X, Y, R);
        q.addColorStop(0, tint(c + 'a6'));
        q.addColorStop(0.5, tint(c + '3d'));
        q.addColorStop(1, tint(c + '00'));
        g.fillStyle = q;
        g.fillRect(0, 0, W, H);
      });
      lyric(L, t, b, {
        id: 'soft',
        k: 1,
        y: H * 0.5,
        mw: W * 0.84,
        mh: H * (W > H ? 0.6 : 0.46),
        lh: 1.08,
        max: 260,
        kind: 'rise',
        col: '#ffffff',
        hi: '#ffe2a8',
        tc: '#d9dcf0',
        ic: { a: '#ffd76a', b: '#ffffff', c: '#e4572e' }
      });
    }
  },
  {
    /* 唱片转着放歌。滚动歌词在唱片旁边，一句一屏时在唱片下面 */
    n: '黑胶唱片',
    own: true,
    dark: true,
    font: 1,
    ty: 0.84,
    room: () => (cv.width > cv.height ? { x: 0.715, y: 0.5, mw: 0.46, sp: 0.24 } : { x: 0.5, y: 0.7, mw: 0.84, sp: 0.1 }),
    draw(L, t, b) {
      const W = cv.width,
        H = cv.height,
        wide = W > H,
        side = S.mode === 'roll' || S.mode === 'left',
        m = Math.min(W, H),
        X = W * (wide && side ? 0.25 : 0.5),
        Y = H * (wide ? (side ? 0.5 : 0.39) : 0.31),
        R = m * (wide ? (side ? 0.36 : 0.29) : W === H ? 0.23 : 0.34);
      g.fillStyle = grad(0, H, '#3a2f38', '#191519');
      g.fillRect(0, 0, W, H);
      const q = g.createRadialGradient(X, Y, R * 0.5, X, Y, R * 2.3);
      q.addColorStop(0, tint('#c9855a59'));
      q.addColorStop(1, tint('#c9855a00'));
      g.fillStyle = q;
      g.fillRect(0, 0, W, H);
      record(X, Y, R, t);
      const at = wide ? (side ? null : 0.83) : 0.7,
        text = {
          id: 'disc',
          k: 1,
          y: H * (at || 0.5),
          mw: W * (side && wide ? 0.42 : 0.86),
          mh: H * (wide ? (side ? 0.5 : 0.24) : 0.26),
          lh: 1.06,
          max: m * 0.13,
          kind: 'rise',
          col: '#fff6ea',
          hi: '#ffc98f',
          tc: '#e8d3bd',
          ic: { a: '#ffc98f', b: '#ffffff', c: '#e4572e' }
        };
      g.save();
      if (side && wide) g.translate(W * 0.215, 0);
      lyric(L, t, b, text);
      g.restore();
    }
  },
  {
    /* 封面摆在一边，背景是封面化开的颜色。滚动歌词在封面旁边，竖屏在下面 */
    n: '专辑封面',
    own: true,
    dark: true,
    font: 1,
    ty: 0.84,
    room: () =>
      cv.width > cv.height
        ? { x: 0.7, y: 0.48, mw: 0.48, sp: 0.24 }
        : { x: 0.5, y: { v: 0.66, p: 0.72, s: 0.755 }[shapeOf()] || 0.7, mw: 0.84, sp: shapeOf() === 'p' ? 0.1 : 0.085 },
    draw(L, t, b) {
      const W = cv.width,
        H = cv.height,
        wide = W > H,
        side = wide && S.mode !== 'sub',
        m = coverOr(),
        q = shapeOf(),
        z = wide ? H * (side ? 0.5 : 0.46) : W * ({ v: 0.54, p: 0.46, s: 0.36 }[q] || 0.46),
        X = W * (side ? 0.24 : 0.5),
        Y = H * (wide ? (side ? 0.44 : 0.36) : { v: 0.255, p: 0.25, s: 0.24 }[q] || 0.25);
      coverFlow(m, t, b);
      coverBox(m, X, Y, z, side ? W * 0.36 : W * 0.8, b);
      coverTone();
      g.save();
      if (side) g.translate(W * 0.2, 0);
      lyric(L, t, b, {
        id: 'cover',
        k: 1,
        y: H * (wide ? 0.48 : { v: 0.66, p: 0.72, s: 0.755 }[q] || 0.7),
        mw: W * (side ? 0.46 : 0.86),
        mh: H * (wide ? 0.5 : 0.2),
        lh: 1.06,
        max: Math.min(W, H) * 0.13,
        kind: 'rise',
        col: '#ffffff',
        hi: '#ffffff',
        tc: '#e4e4ee',
        ic: { a: '#ffd76a', b: '#ffffff', c: '#e4572e' }
      });
      g.restore();
      /* 歌词整个往右挪过，拖动用的框也跟着挪 */
      if (side && pen.box) pen.box = { ...pen.box, x: pen.box.x + W * 0.2, cx: pen.box.cx + W * 0.2 };
    }
  }
];
/* 一张转着的唱片和唱针。标签上写歌名和歌手 */
function record(X, Y, R, t) {
  g.save();
  g.translate(X, Y);
  g.fillStyle = '#00000059';
  disc(R * 0.03, R * 0.06, R * 1.02);
  g.fillStyle = '#141315';
  disc(0, 0, R);
  g.lineWidth = Math.max(1, R * 0.004);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = i % 6 === 5 ? '#00000099' : '#ffffff0f';
    g.beginPath();
    g.arc(0, 0, R * (0.42 + i * 0.0216), 0, 7);
    g.stroke();
  }
  /* 灯照在纹路上的反光是不跟着转的 */
  for (const a of [-0.75, 2.39]) {
    const c = g.createConicGradient(a - 0.42, 0, 0);
    c.addColorStop(0, '#ffffff00');
    c.addColorStop(0.067, '#ffffff2e');
    c.addColorStop(0.134, '#ffffff00');
    g.fillStyle = c;
    disc(0, 0, R * 0.985);
  }
  g.rotate(t * 1.75);
  g.fillStyle = '#d9663f';
  disc(0, 0, R * 0.37);
  g.strokeStyle = '#f3c79b';
  g.lineWidth = R * 0.008;
  g.beginPath();
  g.arc(0, 0, R * 0.335, 0, 7);
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff3e2';
  const put = (s, y, z, w) => {
    if (!s) return;
    g.font = trFont(z);
    const k = g.measureText(s).width;
    if (k > w) g.font = trFont((z * w) / k);
    g.fillText(s, 0, y);
  };
  put(S.ttl, -R * 0.13, R * 0.085, R * 0.56);
  put(S.sub, R * 0.15, R * 0.055, R * 0.5);
  g.fillStyle = '#191519';
  disc(0, 0, R * 0.03);
  g.restore();
  /* 唱针 */
  g.save();
  g.translate(X + R * 1.08, Y - R * 0.86);
  g.rotate(0.42 + 0.004 * Math.sin(t * 9));
  g.lineCap = 'round';
  g.strokeStyle = '#d8d2cc';
  g.lineWidth = R * 0.028;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, R * 0.92);
  g.stroke();
  g.fillStyle = '#efe9e2';
  g.fillRect(-R * 0.034, R * 0.9, R * 0.068, R * 0.15);
  g.fillStyle = '#7d7671';
  disc(0, 0, R * 0.085);
  g.fillStyle = '#d8d2cc';
  disc(0, 0, R * 0.045);
  g.restore();
}
