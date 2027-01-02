/* 节拍：找重音、估计速度、排出整首歌的拍点 */
/* 快速傅里叶变换。bits 先把次序排好，fft 正着变。听歌的后台线程也用这两个，在 align.js 里一起交过去 */
function bits(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
}
function fft(re, im) {
  const n = re.length;
  bits(re, im);
  for (let s = 2; s <= n; s <<= 1) {
    const h = s >> 1,
      a = (-2 * Math.PI) / s;
    for (let k = 0; k < h; k++) {
      const c = Math.cos(a * k),
        d = Math.sin(a * k);
      for (let i = k; i < n; i += s) {
        const q = i + h,
          x = re[q] * c - im[q] * d,
          y = re[q] * d + im[q] * c;
        re[q] = re[i] - x;
        im[q] = im[i] - y;
        re[i] += x;
        im[i] += y;
      }
    }
  }
}
/* 拍点、重音、波形，都是秒 */
let beats = [],
  onsets = [],
  peaks = [];
let EV = null;
function track(bl) {
  const { e, fr, n, lo, lag0, D: DU } = EV;
  const D = new Float32Array(n),
    P = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    let m = 0,
      mp = -1;
    for (let j = i - 2 * bl; j <= i - bl / 2; j++) {
      const q = Math.round(j);
      if (q < 0) continue;
      const v = D[q] - 60 * Math.log((i - q) / bl) ** 2;
      if (v > m) {
        m = v;
        mp = q;
      }
    }
    D[i] = e[i] + m;
    P[i] = mp;
  }
  let i = n - 1;
  for (let k = Math.max(0, n - bl); k < n; k++) if (D[k] > D[i]) i = k;
  beats = [];
  while (i >= 0) {
    beats.unshift(i / fr + lag0);
    i = P[i];
  }
  {
    const at = d =>
      beats.reduce((a, b) => {
        const c = Math.round((b - lag0) * fr + d);
        let m = 0;
        for (let j = c - 3; j <= c + 3; j++) m = Math.max(m, lo[j] || 0);
        return a + m;
      }, 0);
    if (at(bl / 2) > at(0) * 1.15) beats = beats.map(b => b + bl / 2 / fr);
  }
  if (beats.length < 2) beats = Array.from({ length: Math.ceil(DU / 0.6) }, (_, i) => i * 0.6);
  const st = beats.length > 3 ? (beats[beats.length - 1] - beats[0]) / (beats.length - 1) : 0.6;
  while (beats[0] - st >= 0) beats.unshift(beats[0] - st);
  while (beats[beats.length - 1] + st < DU) beats.push(beats[beats.length - 1] + st);
}
async function analyse(b, live) {
  const R = 22050,
    o = new OfflineAudioContext(1, Math.ceil(b.duration * R), R),
    s = o.createBufferSource();
  s.buffer = b;
  s.connect(o.destination);
  s.start();
  const x = (await o.startRendering()).getChannelData(0);
  const N = 1024,
    H = 256,
    fr = R / H,
    n = Math.max(1, Math.floor((x.length - N) / H)),
    fl = new Float32Array(n),
    lo = new Float32Array(n),
    win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  let pv = new Float32Array(N / 2);
  const re = new Float32Array(N),
    im = new Float32Array(N);
  if (!live()) return;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < N; k++) {
      re[k] = x[i * H + k] * win[k];
      im[k] = 0;
    }
    fft(re, im);
    let f = 0;
    const m = new Float32Array(N / 2);
    for (let k = 1; k < N / 2; k++) {
      m[k] = Math.log1p(20 * Math.hypot(re[k], im[k]));
      if (m[k] > pv[k]) {
        f += m[k] - pv[k];
        if (k < 8) lo[i] += i ? m[k] - pv[k] : 0;
      }
    }
    fl[i] = i ? f : 0;
    pv = m;
    if (i % 3000 === 2999) {
      await new Promise(r => setTimeout(r));
      if (!live()) return;
    }
  }
  const w = Math.round(fr * 0.4),
    e = new Float32Array(n);
  let sm = 0;
  for (let i = -w; i < n; i++) {
    if (i + w < n) sm += fl[i + w];
    if (i - w - 1 >= 0) sm -= fl[i - w - 1];
    if (i >= 0) e[i] = Math.max(0, fl[i] - sm / (2 * w + 1));
  }
  let sd = 0;
  for (const v of e) sd += v * v;
  sd = Math.sqrt(sd / n) || 1;
  for (let i = 0; i < n; i++) e[i] /= sd;
  const lag0 = N / 2 / R;
  onsets = [];
  for (let i = 2; i < n - 2; i++)
    if (e[i] > 0.8 && e[i] >= e[i - 1] && e[i] > e[i + 1] && e[i] >= e[i - 2] && e[i] > e[i + 2]) onsets.push(i / fr + lag0);
  EV = { e, fr, n, lo, lag0, D: b.duration };
  let best = 0,
    bl = Math.round(fr * 0.6);
  const ac_ = L => {
    let q = 0;
    for (let i = L; i < n; i++) q += e[i] * e[i - L];
    return q / (n - L);
  };
  for (let L = Math.round((fr * 60) / 180); L <= fr; L++) {
    const b_ = (60 * fr) / L,
      q = (ac_(L) + 0.7 * ac_(2 * L) + 0.7 * ac_(4 * L)) * Math.exp(-0.5 * (Math.log2(b_ / 100) / 0.8) ** 2);
    if (q > best) {
      best = q;
      bl = L;
    }
  }
  EV.bl = bl;
  track(bl);
  peaks = peaksOf(x, R, b.duration, 3);
}
/* 每百分之一秒最响有多响，画波形用。x 声音，R 一秒多少个数，step 隔几个看一眼 */
function peaksOf(x, R, len, step = 1) {
  return Array.from({ length: Math.ceil(len * 100) }, (_, k) => {
    let m = 0;
    for (let j = Math.floor((k * R) / 100), z = Math.min(x.length, j + R / 100); j < z; j += step) m = Math.max(m, Math.abs(x[j]));
    return m;
  });
}
/* 第 t 秒在第几拍。i 第几拍，p 这一拍还剩多少劲（1 到 0），x 带小数的拍子，d 过去了几秒 */
function beatAt(t) {
  let lo = 0,
    hi = beats.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    beats[m] <= t ? (lo = m + 1) : (hi = m);
  }
  const i = Math.max(0, lo - 1),
    a = beats[lo - 1] ?? 0,
    b = beats[lo] ?? a + 0.6;
  /* p 鼓点有多响：一下子起来太硬，留 0.05 秒往上走 */
  const d = t - a;
  return { i, p: d < 0.05 ? d / 0.05 : Math.exp(-(d - 0.05) * 7), x: i + clamp((t - a) / (b - a || 1)), d };
}
