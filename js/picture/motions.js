/* 字怎么出场。unit 是一次动一个词还是一个字母；at(p) 返回这一刻的位移、旋转、缩放、透明度。
   p：a 出现了多少秒（字母已经错开），d 这个词唱多久，i/n 第几个字母/共几个，z 字号，q 词宽，s 随机种子，t 现在几秒。
   len 是整个动作平常要多久；词唱得比这短，动作会自动加快，唱完时一定到位。
   需要特别画法的写 draw(p, paint)。mood 正数适合热闹的段落，负数适合安静的 */
const spring = (a, f = 13, k = 6) => 1 - Math.exp(-k * a) * Math.cos(f * a);
const MOTIONS = {
  strokes: {
    n: '毛笔逐笔写',
    write: true,
    mood: -0.4,
    draw(p, paint) {
      const A = [...p.txt],
        H = A.map(hanOf),
        a = p.a;
      if (!H.some(Boolean)) {
        MOTIONS.ink.draw(p, paint);
        return;
      }
      /* 笔画多的写久一点；词唱得短就写快，唱完前一定写完 */
      const n = H.reduce((s, h) => s + (h ? h.S.length : 1), 0),
        T = Math.min(Math.max(0.16, p.d * 0.88), 0.1 * n + 0.12),
        u = clamp(a / T) * A.length;
      if (u >= A.length) {
        paint();
        return;
      }
      const at = i => ((i - (A.length - 1) / 2) * p.q) / A.length;
      /* 正在写的字还没成形，先不描边，写完了才有 */
      if (pen.rim) return;
      if (p.lk === 'brush') {
        H.forEach((h, i) => {
          if (!h || u <= i) return;
          g.save();
          g.translate(at(i), 0);
          writeHan(h, p.z, p.col, clamp(u - i));
          g.restore();
        });
        return;
      }
      /* 别的字体：按笔顺一笔笔露出来 */
      const c = onSheet('pen', () => {
        paint();
        g.globalCompositeOperation = 'destination-in';
        const m = onSheet('mask', () =>
          H.forEach((h, i) => {
            if (u <= i) return;
            g.save();
            g.translate(at(i), 0);
            if (h) writeHan(h, p.z, '#000000', clamp(u - i), 150);
            else g.fillRect(-p.z / 2, -p.z * 0.6, p.z * clamp(u - i), p.z * 1.2);
            g.restore();
          })
        );
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.drawImage(m, 0, 0);
      });
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(c, 0, 0);
      g.restore();
    }
  },
  press: {
    len: 0.14,
    n: '盖章',
    mood: 0.4,
    at: p => {
      const s = clamp(p.a / 0.13);
      return { sx: 1.75 - 0.75 * s * s, sy: 1.75 - 0.75 * s * s, al: 0.25 + 0.75 * s, r: (rnd(p.s) - 0.5) * 0.12 };
    }
  },
  pop: {
    len: 0.2,
    n: '弹出',
    mood: 0.5,
    at: p => {
      const s = 0.5 + 0.5 * back(p.a / 0.2);
      return { sx: s, sy: s };
    }
  },
  turn: {
    len: 0.24,
    n: '转着弹出',
    mood: 0.4,
    at: p => {
      const s = back(p.a / 0.24);
      return { r: (1 - s) * -0.25, sx: s || 0.01, sy: s || 0.01 };
    }
  },
  rise: {
    len: 0.3,
    n: '浮上来',
    mood: -0.4,
    at: p => {
      const s = out(p.a / 0.3);
      return { y: (1 - s) * p.z * 0.6, al: s, r: (rnd(p.s) - 0.5) * 0.05 };
    }
  },
  ghost: {
    len: 0.35,
    n: '先淡后亮',
    mood: -0.6,
    ghost: true,
    at: p => {
      const s = out(p.a / 0.35);
      return { al: 0.3 + 0.7 * s, sx: 1.12 - 0.12 * s, sy: 1.12 - 0.12 * s };
    }
  },
  ink: {
    write: true,
    n: '一笔写出',
    mood: -0.7,
    draw(p, paint) {
      const s = clamp(p.a / Math.min(0.45, Math.max(0.1, p.d)));
      g.beginPath();
      g.rect(-p.q / 2 - p.z * 0.3, -p.z, (p.q + p.z * 0.6) * s, p.z * 2);
      g.clip();
      paint();
    }
  },
  type: { len: 0.02, n: '打字机', mood: 0, unit: 'letter', gap: 0.07, at: p => ({ al: 1, bar: p.last && p.a < 0.35 }) },
  fall: {
    len: 0.42,
    n: '字母掉落',
    mood: 0.5,
    unit: 'letter',
    gap: 0.045,
    at: p => {
      const s = clamp(p.a / 0.42),
        h = s < 0.62 ? 1 - (s / 0.62) ** 2 : 0.16 * Math.sin(((s - 0.62) / 0.38) * Math.PI);
      return { y: -h * p.z * 1.5, r: (1 - out(p.a / 0.42)) * (rnd(p.s) - 0.5) * 1.2, al: clamp(p.a / 0.08) };
    }
  },
  flip: {
    len: 0.3,
    n: '翻牌',
    mood: 0.2,
    unit: 'letter',
    gap: 0.05,
    at: p => {
      const s = clamp(p.a / 0.3),
        k = Math.abs(Math.cos(s * Math.PI * 1.5));
      return {
        sy: s >= 1 ? 1 : Math.max(0.04, k),
        ch: s < 0.66 && /[a-z0-9]/i.test(p.ch) ? String.fromCharCode(65 + Math.floor(rnd(p.s + Math.floor(p.a * 20)) * 26)) : null
      };
    }
  },
  slam: {
    len: 0.16,
    n: '砸下来',
    mood: 1,
    at: p => {
      const s = clamp(p.a / 0.14),
        k = 1 + 1.7 * (1 - s) ** 2,
        h = p.a > 0.14 ? Math.exp(-(p.a - 0.14) * 11) * p.z * 0.06 : 0;
      return { sx: k, sy: k, al: 0.25 + 0.75 * s, x: Math.sin(p.a * 90) * h, y: Math.cos(p.a * 77) * h };
    }
  },
  glitch: {
    len: 0.28,
    n: '故障',
    mood: 0.9,
    draw(p, paint) {
      const on = p.a < 0.28 || (pen.beat.p > 0.55 && rnd(p.s + pen.beat.i) > 0.55);
      if (!on) {
        paint();
        return;
      }
      const f = Math.floor(p.t * 24),
        h = p.z * 1.5;
      for (let i = 0; i < 6; i++) {
        g.save();
        g.beginPath();
        g.rect(-p.q, -h / 2 + (i * h) / 6, p.q * 2, h / 6 + 0.5);
        g.clip();
        g.translate((rnd(f * 7 + i) - 0.5) * p.z * 0.42 * (rnd(f + i * 3) > 0.45 ? 1 : 0), 0);
        const a = g.globalAlpha;
        g.globalAlpha = a * 0.75;
        g.save();
        g.translate(-p.z * 0.05, 0);
        paint('#ff2f6d');
        g.restore();
        g.save();
        g.translate(p.z * 0.05, 0);
        paint('#25e6e0');
        g.restore();
        g.globalAlpha = a;
        paint();
        g.restore();
      }
    }
  },
  jelly: {
    len: 0.45,
    n: '果冻',
    mood: 0.7,
    at: p => {
      const s = spring(p.a, 15, 5.5),
        w = 0.16 * Math.exp(-p.a * 4) * Math.sin(p.a * 19) + 0.05 * pen.beat.p;
      return { sx: Math.max(0.02, s + w), sy: Math.max(0.02, s - w) };
    }
  },
  wave: {
    len: 0.25,
    n: '一直在晃',
    mood: 0.1,
    unit: 'letter',
    gap: 0.025,
    at: p => {
      const s = out(p.a / 0.25);
      return {
        y: Math.sin(p.t * 4.2 - p.i * 0.55) * p.z * 0.075 + (1 - s) * p.z * 0.4,
        al: s,
        r: Math.cos(p.t * 4.2 - p.i * 0.55) * 0.05
      };
    }
  },
  zoom: {
    len: 0.22,
    n: '冲到眼前',
    mood: 0.8,
    draw(p, paint) {
      const s = out(p.a / 0.22),
        a = g.globalAlpha;
      if (s < 1)
        for (let i = 3; i; i--) {
          const k = Math.max(0.02, s - i * 0.13);
          g.save();
          g.globalAlpha = a * 0.16 * (1 - s);
          g.scale(k, k);
          paint();
          g.restore();
        }
      const k = Math.max(0.02, s);
      g.scale(k, k);
      paint();
    }
  },
  gather: {
    len: 0.5,
    n: '四面聚拢',
    mood: -0.2,
    unit: 'letter',
    gap: 0.02,
    at: p => {
      const s = out(p.a / 0.5),
        r = rnd(p.s) * 6.283,
        d = (1 - s) * p.z * (1 + 1.6 * rnd(p.s + 5));
      return { x: Math.cos(r) * d, y: Math.sin(r) * d, r: (1 - s) * (rnd(p.s + 9) - 0.5) * 4, al: s };
    }
  },
  slide: {
    len: 0.28,
    n: '左右滑入',
    mood: 0.4,
    at: p => {
      const s = out(p.a / 0.28),
        v = p.k % 2 ? 1 : -1;
      return { x: v * (1 - s) * p.W * 0.3, al: clamp(p.a / 0.1), skew: v * (1 - s) * 0.5 };
    }
  },
  blinds: {
    len: 0.38,
    n: '百叶窗',
    mood: 0.3,
    draw(p, paint) {
      const s = out(p.a / 0.38),
        h = p.z * 1.5;
      if (s > 0.995) {
        paint();
        return;
      }
      for (let i = 0; i < 7; i++) {
        g.save();
        g.beginPath();
        g.rect(-p.q, -h / 2 + (i * h) / 7, p.q * 2, h / 7 + 0.5);
        g.clip();
        g.globalAlpha *= clamp(s * 1.6);
        g.translate((i % 2 ? 1 : -1) * (1 - s) * (p.q * 0.5 + p.z * 0.6), 0);
        paint();
        g.restore();
      }
    }
  },
  sing: {
    n: '卡拉OK 填色',
    mood: 0,
    ghost: true,
    draw(p, paint, dim) {
      const a = g.globalAlpha;
      g.save();
      g.globalAlpha = a * 0.24;
      dim();
      g.restore();
      const s = clamp(p.a / Math.max(0.12, p.d));
      g.beginPath();
      g.rect(-p.q / 2 - p.z * 0.3, -p.z, p.z * 0.3 + (p.q + p.z * 0.06) * s + (s >= 1 ? p.z * 0.3 : 0), p.z * 2);
      g.clip();
      paint();
    }
  },
  curtain: {
    len: 0.34,
    n: '从底下升起',
    mood: -0.1,
    unit: 'letter',
    gap: 0.03,
    at: p => {
      const s = out(p.a / 0.34);
      return { y: (1 - s) * p.z * 1.15, mask: s < 1 ? { y: (1 - s) * p.z * 1.15 } : null };
    }
  },
  hop: {
    len: 0.2,
    n: '踩着拍子跳',
    mood: 0.8,
    unit: 'letter',
    gap: 0.03,
    at: p => {
      const s = back(p.a / 0.2),
        k = Math.max(0, 1 - Math.abs(pen.beat.d * 9 - p.i * 0.5) * 1.1);
      return { sx: s || 0.01, sy: s || 0.01, y: -p.z * 0.2 * k };
    }
  },
  swing: {
    len: 0.8,
    n: '挂着晃',
    mood: 0,
    at: p => ({ r: Math.exp(-p.a * 2.6) * Math.cos(p.a * 8) * 0.55 * (p.k % 2 ? 1 : -1), py: -0.6, al: clamp(p.a / 0.08) })
  },
  focus: {
    len: 0.5,
    n: '慢慢聚焦',
    mood: -0.8,
    draw(p, paint) {
      const s = out(p.a / 0.5),
        a = g.globalAlpha;
      if (s > 0.98) {
        paint();
        return;
      }
      const d = (1 - s) * p.z * 0.16;
      for (let i = 0; i < 6; i++) {
        g.save();
        g.globalAlpha = a * (0.1 + 0.12 * s);
        g.translate(Math.cos(i * 1.047) * d, Math.sin(i * 1.047) * d);
        paint();
        g.restore();
      }
      g.globalAlpha = a * s * s;
      paint();
    }
  },
  roll: {
    len: 0.4,
    n: '字母打转',
    mood: 0.6,
    unit: 'letter',
    gap: 0.04,
    at: p => {
      const s = out(p.a / 0.4);
      return { r: (1 - s) * -4.5, sx: Math.max(0.02, s), sy: Math.max(0.02, s), y: (1 - s) * -p.z * 0.4 };
    }
  }
};
