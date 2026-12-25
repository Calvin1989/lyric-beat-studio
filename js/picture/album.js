/* 照片怎么动。draw(m, W, H, o)：m 当前这张，o.all 这一段的全部照片，o.p 段落进行到几成，o.dir 第几种走法，o.at(q, 自动) 照片 q 露出哪一部分：拖过的用拖的，没拖过用自动的，
   o.b 拍子，o.k 换到第几张，o.a 换过来多少秒。per 是几拍换一张 */
const pic = m => m.now || m.v || m.b; /* now 是导出时解出来的那一帧 */
/* 铺满一个框，fx fy 是焦点，z 是放大倍数 */
function crop(m, x, y, w, h, fx, fy, z = 1) {
  const k = Math.max(w / m.w, h / m.h) * z,
    sw = w / k,
    sh = h / k;
  g.drawImage(pic(m), (m.w - sw) * fx, (m.h - sh) * fy, sw, sh, x, y, w, h);
}
/* 很模糊的底：缩到很小再放大，几乎不花时间 */
const tinyPic = document.createElement('canvas');
function haze(m, W, H) {
  const w = (tinyPic.width = 36),
    h = (tinyPic.height = Math.max(8, Math.round((36 * H) / W))),
    x = tinyPic.getContext('2d'),
    k = Math.max(w / m.w, h / m.h) * 1.1;
  x.imageSmoothingQuality = 'high';
  x.drawImage(pic(m), (w - m.w * k) / 2, (h - m.h * k) / 2, m.w * k, m.h * k);
  g.imageSmoothingQuality = 'high';
  g.drawImage(tinyPic, 0, 0, W, H);
}
const FOCUS = [
  [0.5, 0.42],
  [0.25, 0.35],
  [0.75, 0.4],
  [0.5, 0.7],
  [0.35, 0.2]
];
/* 只有一张照片时，每换一次露出不同的地方；有好几张就都露出中间 */
const autoAt = (all, k) => (all.length < 2 ? FOCUS[k % 5] : undefined);
const PANS = {
  still: {
    n: '不动',
    per: 8,
    draw(m, W, H, o) {
      crop(m, 0, 0, W, H, ...o.at(m));
    }
  },
  push: {
    n: '慢慢推近',
    per: 8,
    draw(m, W, H, o) {
      const { p, dir } = o,
        [fx, fy] = o.at(m),
        z = dir === 1 ? 1.16 - 0.14 * p : 1.02 + 0.14 * p,
        k = Math.max(W / m.w, H / m.h) * z,
        w = m.w * k,
        h = m.h * k,
        px = dir === 2 ? clamp(fx - 0.15 + 0.3 * p) : fx;
      g.drawImage(pic(m), (W - w) * px, (H - h) * fy, w, h);
    }
  },
  beat: {
    n: '跟着鼓点切',
    per: 4,
    draw(m, W, H, o) {
      const F_ = o.at(m, autoAt(o.all, o.k)),
        z = (o.all.length > 1 ? 1.06 : 1.08 + 0.34 * ((o.k * 2) % 3) * 0.5) + 0.16 * Math.exp(-o.a * 9) + 0.035 * o.b.p + 0.012 * o.a;
      g.save();
      g.translate(W / 2, H / 2);
      g.rotate((o.k % 2 ? 1 : -1) * 0.02 * Math.exp(-o.a * 6));
      crop(m, -W * 0.52, -H * 0.52, W * 1.04, H * 1.04, F_[0], F_[1], z);
      g.restore();
      if (o.a < 0.12) {
        g.fillStyle = `rgba(255,255,255,${0.35 * (1 - o.a / 0.12)})`;
        g.fillRect(0, 0, W, H);
      }
    }
  },
  deep: {
    n: '立体推近',
    per: 8,
    draw(m, W, H, o) {
      const x = Math.sin(o.p * 3 + o.dir) * 0.06,
        [fx, fy] = o.at(m);
      crop(m, 0, 0, W, H, clamp(fx - x), fy, 1.04 + 0.05 * o.p);
      /* 后面虚一点，前面才显得近 */
      g.save();
      g.globalAlpha *= 0.7;
      haze(m, W, H);
      g.restore();
      const c = onSheet('deep', () => {
        crop(m, 0, 0, W, H, clamp(fx + x), fy, 1.12 + 0.24 * o.p);
        g.globalCompositeOperation = 'destination-in';
        g.save();
        g.translate(W / 2, H * 0.55);
        g.scale(1, H / W);
        const s = g.createRadialGradient(0, 0, W * 0.16, 0, 0, W * 0.5);
        s.addColorStop(0, 'rgba(0,0,0,1)');
        s.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = s;
        g.fillRect(-W, -W, W * 2, W * 2);
        g.restore();
      });
      lay(c);
    }
  },
  album: {
    n: '相册散落',
    per: 4,
    draw(m, W, H, o) {
      haze(o.all[0], W, H);
      g.fillStyle = 'rgba(20,14,12,.42)';
      g.fillRect(0, 0, W, H);
      const M = Math.min(W, H),
        w = M * 0.6,
        h = w * 1.12;
      for (let j = Math.max(0, o.k - 5); j <= o.k; j++) {
        const q = o.all[j % o.all.length],
          a = j === o.k ? o.a : 9,
          s = 1 + 0.5 * (1 - out(a / 0.3)),
          F_ = o.at(q, autoAt(o.all, j));
        g.save();
        g.globalAlpha *= clamp(a / 0.12);
        g.translate(W * (0.5 + [-0.26, 0.25, -0.04, 0.3, -0.31, 0.06][j % 6]), H * (0.5 + [-0.1, 0.1, 0.16, -0.14, 0.14, -0.16][j % 6]));
        g.rotate((rnd(j * 3 + 1) - 0.5) * 0.42 + (1 - out(a / 0.3)) * 0.3);
        g.scale(s, s);
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(-w / 2 + 8, -h / 2 + 12, w, h);
        g.fillStyle = '#fbf8f1';
        g.fillRect(-w / 2, -h / 2, w, h);
        const e = w * 0.055;
        crop(q, -w / 2 + e, -h / 2 + e, w - e * 2, h - e * 4, F_[0], F_[1], o.all.length > 1 ? 1 : 1.35);
        g.restore();
      }
    }
  },
  film: {
    n: '胶片滚动',
    per: 1e9,
    draw(m, W, H, o) {
      g.fillStyle = '#14100f';
      g.fillRect(0, 0, W, H);
      const v = W > H,
        n = v ? 3 : 2,
        w = W / n,
        h = w * 0.72;
      for (let c = 0; c < n; c++) {
        const s = ((c % 2 ? -1 : 1) * (o.t * 0.16 + (o.b.i + out(o.b.d / 0.2)) * 0.12) * h) / h,
          k0 = Math.floor(s),
          f = s - k0;
        g.save();
        g.translate(w * (c + 0.5), H / 2);
        g.rotate(0.05);
        for (let r = -Math.ceil(H / h / 2) - 1; r <= Math.ceil(H / h / 2) + 1; r++) {
          const j = (((r - k0) % 97) + 97) % 97,
            y = (r + f - 0.5) * h,
            q = o.all[(j + c) % o.all.length],
            F_ = o.at(q, FOCUS[(j + c) % 5]);
          crop(q, -w * 0.39, y + h * 0.04, w * 0.78, h * 0.92, F_[0], F_[1], 1.15);
          g.fillStyle = '#e9dfcf';
          for (let e = 0; e < 5; e++)
            for (const d of [-1, 1]) {
              g.beginPath();
              g.roundRect(d * w * 0.44 - w * 0.02, y + ((e + 0.28) * h) / 5, w * 0.04, h * 0.09, w * 0.008);
              g.fill();
            }
        }
        g.restore();
      }
    }
  }
};
