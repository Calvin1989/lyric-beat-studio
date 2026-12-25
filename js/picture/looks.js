/* 字的样子。每种写明名字和画法 paint(s, z, c, w, o)：
   s 要画的字，已经以 (0,0) 居中；z 字号；c 这个画面给的文字颜色；w 字宽；o.a 出现了多少秒，o.n 随机种子。
   想加一种，照着写一条就会出现在界面里 */
const contrast = c => (toLab(hex(c))[0] > 0.62 ? '#22121c' : '#fffaf0');
const mix2 = (a, b, k) => {
  const p = hex(a),
    q = hex(b);
  return (
    '#' +
    p
      .map((v, i) =>
        Math.round(v + (q[i] - v) * k)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
};
const far = (a, b) => {
  const p = toLab(hex(a)),
    q = toLab(hex(b));
  return Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.5, (p[2] - q[2]) * 1.5);
};
/* 第二种颜色：用画面的强调色；和文字太接近时换成深浅相反的，免得糊成一片 */
const second = c =>
  far(pen.accent[0], c) > 0.18
    ? pen.accent[0]
    : ['#ffcf3f', '#ff5c93', '#ffffff'].find(v => far(v, c) > 0.3 && far(v, pen.accent[1]) > 0.3) || mix2(c, contrast(c), 0.55);
const soft_ = z => {
    if (pen.shade) {
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = z * 0.14;
      g.shadowOffsetY = z * 0.03;
    }
  },
  hard_ = () => {
    g.shadowColor = 'transparent';
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
  };
const edge = (s, w, c) => {
    g.lineJoin = 'round';
    g.lineWidth = w;
    g.strokeStyle = c;
    g.strokeText(s, 0, 0);
  },
  face = (s, c, x = 0, y = 0) => {
    g.fillStyle = c;
    g.fillText(s, x, y);
  };
/* 自己定的描边。毛笔字按笔画的轮廓描，印章本来就有底，不描 */
function rimWord(s, z, w, L) {
  const { c, w: k } = pen.rim;
  if (L === LOOKS.seal) return;
  const H = L === LOOKS.brush ? [...s].map(hanOf) : [];
  if (!H.some(Boolean)) {
    edge(s, z * k, c);
    return;
  }
  H.forEach((h, i) => {
    if (!h) return;
    g.save();
    g.translate(((i - (H.length - 1) / 2) * w) / H.length, 0);
    toHan(z);
    g.lineJoin = 'round';
    g.lineWidth = 512 * k;
    g.strokeStyle = c;
    g.stroke(h.all);
    g.restore();
  });
}
const pats = new Map();
function stripes(c, d, z) {
  const k = [tint(c), tint(d), Math.round(z / 6)].join();
  let p = pats.get(k);
  if (!p) {
    const h = Math.max(6, Math.round(z / 7)),
      m = document.createElement('canvas'),
      x = m.getContext('2d');
    m.width = 4;
    m.height = h;
    x.fillStyle = tint(c);
    x.fillRect(0, 0, 4, h);
    x.fillStyle = tint(d);
    x.fillRect(0, Math.round(h * 0.62), 4, Math.ceil(h * 0.38));
    p = g.createPattern(m, 'repeat');
    if (pats.size > 60) pats.clear();
    pats.set(k, p);
  }
  return p;
}
/* 垫在字下面的色块要多高：手写体的 b、g 出头很多，盖不住的那一截和底色一样，就看不见了。
   up、down 是平时的高度，几成字号；不够就按这款字体最高、最低的字放大到刚好盖住 */
const tallMemo = new Map();
bus.on('fonts', () => tallMemo.clear());
function blockOf(s, z, up, down) {
  const zh = isC(s),
    k = zh + g.font.replace(/[\d.]+px/, '');
  let m = tallMemo.get(k);
  if (!m) {
    const q = g.measureText(zh ? '国藏我歌' : 'bdfhklTgjpqy');
    m = [q.actualBoundingBoxAscent / z + 0.05, q.actualBoundingBoxDescent / z + 0.05];
    tallMemo.set(k, m);
  }
  return [Math.max(up, m[0]) * z, Math.max(down, m[1]) * z];
}
const LOOKS = {
  brush: {
    n: '毛笔楷书',
    paint(s, z, c, w) {
      const A = [...s],
        H = A.map(hanOf);
      if (!H.some(Boolean)) {
        /* 夹在毛笔字里的英文用细一点的衬线斜体，才配得上 */
        if (!isC(s)) {
          g.font = font(3, z, false);
          const m = g.measureText(s).width;
          if (m > w) g.font = font(3, (z * w) / m, false);
        }
        face(s, c);
        return;
      }
      soft_(z);
      A.forEach((ch, i) => {
        g.save();
        g.translate(((i - (A.length - 1) / 2) * w) / A.length, 0);
        if (H[i]) writeHan(H[i], z, c, 1);
        else face(ch, c);
        g.restore();
      });
      hard_();
    }
  },
  seal: {
    n: '印章',
    letter: true,
    paint(s, z, c, w, o) {
      const q = isC(s) ? z * 0.93 : Math.max(w * 1.1, z * 0.5);
      g.rotate((rnd(o.n * 2.3) - 0.5) * 0.07);
      sealBlock(q, z * 0.94, o.n);
      if (isC(s)) sealChar(s, z * 0.78, '#fbf3e4');
      else {
        g.scale(0.84, 0.84);
        face(s, '#fbf3e4');
        g.scale(1.19, 1.19);
      }
      sealSpecks(q, z, o.n, '#fbf3e4');
    }
  },
  plain: {
    n: '干净',
    paint(s, z, c) {
      soft_(z);
      face(s, c);
      hard_();
    }
  },
  hollow: {
    n: '空心描边',
    paint(s, z, c) {
      soft_(z);
      edge(s, Math.max(3, z * 0.05), c);
      hard_();
      g.globalAlpha *= 0.14;
      face(s, c);
    }
  },
  solid: {
    n: '立体厚字',
    paint(s, z, c) {
      const d = second(c),
        n = 9;
      edge(s, z * 0.05, contrast(c));
      for (let i = n; i; i--) face(s, i === n ? contrast(c) : d, i * z * 0.013, i * z * 0.013);
      face(s, c);
    }
  },
  long: {
    n: '长影子',
    paint(s, z, c) {
      const d = contrast(c),
        a = g.globalAlpha;
      for (let i = 16; i; i--) {
        g.globalAlpha = a * 0.13 * (1 - i / 17);
        face(s, d, i * z * 0.035, i * z * 0.035);
      }
      g.globalAlpha = a;
      face(s, c);
    }
  },
  sticker: {
    n: '贴纸',
    paint(s, z, c) {
      const d = contrast(c);
      g.shadowColor = 'rgba(0,0,0,.35)';
      g.shadowBlur = z * 0.06;
      g.shadowOffsetY = z * 0.05;
      edge(s, z * 0.24, d);
      hard_();
      face(s, c);
    }
  },
  neon: {
    n: '霓虹灯',
    paint(s, z, c) {
      const d = second(c),
        a = g.globalAlpha,
        f = 0.7 + 0.3 * pen.beat.p;
      for (const [w, q] of [
        [0.3, 0.09],
        [0.19, 0.14],
        [0.1, 0.3]
      ]) {
        g.globalAlpha = a * q * f;
        edge(s, z * w, d);
      }
      g.globalAlpha = a;
      edge(s, z * 0.035, d);
      face(s, '#ffffff');
    }
  },
  grad: {
    n: '渐变',
    paint(s, z, c) {
      const d = second(c),
        q = g.createLinearGradient(0, -z * 0.42, 0, z * 0.42);
      q.addColorStop(0.1, tint(c));
      q.addColorStop(0.95, tint(d));
      soft_(z);
      g.fillStyle = q;
      g.fillText(s, 0, 0);
      hard_();
    }
  },
  stripe: {
    n: '条纹',
    paint(s, z, c) {
      soft_(z);
      g.fillStyle = stripes(c, mix2(c, second(c), 0.8), z);
      g.fillText(s, 0, 0);
      hard_();
      edge(s, z * 0.018, c);
    }
  },
  print: {
    n: '错位套色',
    paint(s, z, c) {
      const d = second(c),
        o = z * (0.035 + 0.02 * pen.beat.p),
        a = g.globalAlpha;
      g.globalAlpha = a * 0.9;
      face(s, d, -o, -o * 0.5);
      g.globalAlpha = a * 0.6;
      face(s, contrast(c), o, o * 0.6);
      g.globalAlpha = a;
      face(s, c);
    }
  },
  double: {
    n: '双层描边',
    paint(s, z, c) {
      edge(s, z * 0.23, c);
      edge(s, z * 0.14, contrast(c));
      face(s, c);
    }
  },
  chrome: {
    n: '金属',
    paint(s, z, c) {
      const q = g.createLinearGradient(0, -z * 0.42, 0, z * 0.42),
        d = contrast(c),
        k = toLab(hex(c))[0] > 0.62;
      [
        [0, mix2(c, '#ffffff', 0.7)],
        [0.42, c],
        [0.5, mix2(c, k ? d : '#ffffff', 0.5)],
        [0.56, mix2(c, '#ffffff', 0.55)],
        [1, mix2(c, second(c), 0.45)]
      ].forEach(([p, v]) => q.addColorStop(p, tint(v)));
      edge(s, z * 0.06, d);
      g.fillStyle = q;
      g.fillText(s, 0, 0);
    }
  },
  marker: {
    n: '荧光笔',
    word: true,
    paint(s, z, c, w, o) {
      const d = second(c),
        k = out(o.a / 0.3),
        [a, b] = blockOf(s, z, 0.36, 0.44);
      g.save();
      g.fillStyle = d;
      g.beginPath();
      g.moveTo(-w / 2 - z * 0.1, -a + z * 0.06);
      g.lineTo(-w / 2 - z * 0.1 + (w + z * 0.2) * k, -a);
      g.lineTo(-w / 2 - z * 0.05 + (w + z * 0.2) * k, b - z * 0.04);
      g.lineTo(-w / 2 - z * 0.14, b);
      g.fill();
      g.restore();
      face(s, contrast(d));
    }
  },
  pill: {
    n: '色块',
    word: true,
    paint(s, z, c, w, o) {
      const d = o.n % 3 === 1 ? second(c) : c,
        [a, b] = blockOf(s, z, 0.52, 0.52);
      g.fillStyle = d;
      g.beginPath();
      g.roundRect(-w / 2 - z * 0.1, -a, w + z * 0.2, a + b, z * 0.14);
      g.fill();
      face(s, contrast(d));
    }
  },
  paper: {
    n: '剪报拼贴',
    letter: true,
    paint(s, z, c, w, o) {
      const r = rnd(o.n * 3.7),
        d = [c, second(c), contrast(c)][Math.floor(rnd(o.n * 1.9) * 3)];
      g.rotate((r - 0.5) * 0.22);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(-w / 2 - z * 0.02, -z * 0.46, w + z * 0.1, z * 1.02);
      g.fillStyle = d;
      g.fillRect(-w / 2 - z * 0.05, -z * 0.5, w + z * 0.1, z);
      face(s, contrast(d));
    }
  },
  echo: {
    n: '重影',
    paint(s, z, c) {
      const a = g.globalAlpha,
        k = 1 + 0.5 * pen.beat.p;
      for (const i of [3, 2, 1])
        for (const v of [-1, 1]) {
          g.save();
          g.globalAlpha = a * (0.42 - 0.11 * i);
          g.translate(0, v * i * z * 0.16 * k);
          edge(s, Math.max(2, z * 0.02), c);
          g.restore();
        }
      face(s, c);
    }
  }
};
/* 重点词：big 放大，line 描边，glow 发光，box 色块。单独指定的词不管这句用什么样子，都按它的来 */
function emWord(s, z, e, w) {
  const A = pen.accent,
    u = 1 + 0.05 * pen.beat.p;
  g.scale(u, u);
  if (e === 'line') {
    edge(s, z * 0.2, A[0]);
    face(s, A[1]);
  } else if (e === 'glow') {
    g.shadowColor = tint(A[0]);
    for (const q of [0.55, 0.3, 0.12]) {
      g.shadowBlur = z * q * (0.8 + 0.5 * pen.beat.p);
      face(s, A[0]);
    }
    hard_();
    g.globalAlpha *= 0.78;
    face(s, '#ffffff');
  } else {
    g.fillStyle = A[0];
    g.beginPath();
    g.roundRect(-w / 2 - z * 0.13, -z * 0.56, w + z * 0.26, z * 1.1, z * 0.12);
    g.fill();
    face(s, A[1]);
  }
}
