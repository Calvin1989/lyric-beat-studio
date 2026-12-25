/* 整套配色和字体。换配色时不改任何一种画面的代码：画布上每次设颜色，都先按明暗映射到这套配色的色阶上，
   亮的还是亮、暗的还是暗，所以文字始终看得清。想加一套，照着写一行放进 THEMES */
const THEMES = [
  { id: '', n: '原色', font: null },
  {
    id: 'retro',
    n: '复古胶片',
    ramp: ['#24140d', '#7a3520', '#c4763a', '#e6c083', '#f8edd3'],
    mix: 0.68,
    font: 4,
    vig: 0.42,
    grain: 0.1,
    tone: ['#c98a4b', 0.32]
  },
  {
    id: 'fresh',
    n: '清新薄荷',
    ramp: ['#0f3d42', '#2a8580', '#86cdb2', '#fbe3b0', '#ffffff'],
    mix: 0.42,
    font: 5,
    tone: ['#7fd0bd', 0.2]
  },
  {
    id: 'dark',
    n: '暗黑绯红',
    ramp: ['#060407', '#1b0d16', '#6a1030', '#e0304f', '#fbeef0'],
    mix: 0.74,
    font: 6,
    vig: 0.5,
    tone: ['#7a1430', 0.38]
  },
  {
    id: 'mono',
    n: '黑白',
    ramp: ['#0a0a0a', '#3c3c3c', '#858585', '#d0d0d0', '#ffffff'],
    mix: 1,
    font: 6,
    vig: 0.3,
    grain: 0.08,
    tone: ['#808080', 1]
  },
  {
    id: 'cream',
    n: '奶油粉',
    ramp: ['#5b2338', '#b4536f', '#ef9aa6', '#fbd3c6', '#fff7ee'],
    mix: 0.66,
    font: 7,
    tone: ['#f0a3b0', 0.24]
  },
  {
    id: 'gold',
    n: '午夜蓝金',
    ramp: ['#060b1f', '#16275a', '#4a5f9a', '#e2b75c', '#fff3d4'],
    mix: 0.72,
    font: 9,
    vig: 0.35,
    tone: ['#28427f', 0.34]
  }
];
const theme = () => THEMES.find(x => x.id === (S.theme || '')) || THEMES[0];
const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
  gam = v => Math.round(255 * clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
function toLab([r, g_, b]) {
  r = lin(r);
  g_ = lin(g_);
  b = lin(b);
  const l = Math.cbrt(0.4122 * r + 0.5363 * g_ + 0.0515 * b),
    m = Math.cbrt(0.2119 * r + 0.6807 * g_ + 0.1074 * b),
    s = Math.cbrt(0.0883 * r + 0.2817 * g_ + 0.63 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}
function toRgb([L, a, b]) {
  const l = (L + 0.3963 * a + 0.2158 * b) ** 3,
    m = (L - 0.1056 * a - 0.0639 * b) ** 3,
    s = (L - 0.0895 * a - 1.2915 * b) ** 3;
  return [gam(4.0767 * l - 3.3077 * m + 0.231 * s), gam(-1.2684 * l + 2.6098 * m - 0.3413 * s), gam(-0.0042 * l - 0.7034 * m + 1.7076 * s)];
}
const hex = h => {
  h = h.slice(1);
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
};
/* '#rrggbb' 或者 'rgb(…)' 变成三个数 */
const rgbOf = v =>
  v[0] === '#'
    ? hex(v)
    : v
        .match(/[\d.]+/g)
        .slice(0, 3)
        .map(Number);
const RAW = new Set(['#c2272d']); /* 对唱的颜色、印章的红色不受整套配色影响 */
let tints = new Map(),
  tintOf = '';
function tint(v) {
  const T = theme();
  /* 对唱的颜色、自己定的颜色（最后两位是 ff）不变 */
  if (!T.ramp || RAW.has(v) || (v.length === 9 && v.endsWith('ff'))) return v;
  if (tintOf !== T.id) {
    tints.clear();
    tintOf = T.id;
  }
  let r = tints.get(v);
  if (r) return r;
  let c,
    al = 1;
  if (v[0] === '#') {
    c = hex(v);
    if (v.length === 9) al = parseInt(v.slice(7), 16) / 255;
  } else {
    const m = v.match(/[\d.]+/g);
    if (!m || m.length < 3) return v;
    c = m.slice(0, 3).map(Number);
    if (m[3]) al = +m[3];
  }
  const q = toLab(c),
    R = T.lab || (T.lab = T.ramp.map(x => toLab(hex(x)))),
    p = clamp((q[0] - 0.08) / 0.9) * (R.length - 1),
    i = Math.min(R.length - 2, Math.floor(p)),
    f = p - i,
    z = R[i].map((x, k) => x + (R[i + 1][k] - x) * f),
    o = toRgb(z.map((x, k) => x * T.mix + q[k] * (1 - T.mix)));
  r = al < 1 ? `rgba(${o},${al.toFixed(3)})` : `rgb(${o})`;
  tints.set(v, r);
  return r;
}
swapColor.fn = tint;
let noise = null;
/* 四角压暗和胶片颗粒 */
function finish(t) {
  const T = theme(),
    W = cv.width,
    H = cv.height;
  if (T.vig) {
    const s = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    s.addColorStop(0, 'rgba(0,0,0,0)');
    s.addColorStop(1, `rgba(0,0,0,${T.vig})`);
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
  }
  if (T.grain) {
    if (!noise) {
      noise = document.createElement('canvas');
      noise.width = noise.height = 256;
      const x = noise.getContext('2d'),
        d = x.createImageData(256, 256);
      for (let i = 0; i < 65536; i++) {
        const v = rnd(i) * 255;
        d.data.set([v, v, v, 255], i * 4);
      }
      x.putImageData(d, 0, 0);
    }
    const f = Math.floor(t * 12),
      ox = Math.floor(rnd(f) * 256),
      oy = Math.floor(rnd(f + 9) * 256);
    g.save();
    g.globalAlpha = T.grain;
    g.globalCompositeOperation = 'overlay';
    g.translate(-ox * 2, -oy * 2);
    g.scale(2, 2);
    g.fillStyle = g.createPattern(noise, 'repeat');
    g.fillRect(0, 0, W / 2 + 256, H / 2 + 256);
    g.restore();
  }
}
