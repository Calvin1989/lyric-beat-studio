/* 唱到下雨、下雪、落花、落叶，就从天上往下撒纸片，这一句唱完再慢慢停。每一片的位置都由编号算出来，预览和导出一模一样 */
const SKIES = {
  rain: {
    n: 90,
    v: 1.5,
    z: 0.055,
    draw(r) {
      g.fillStyle = '#eef4f8';
      g.fillRect(-r * 0.045, -r, r * 0.09, r * 2);
      g.fillStyle = '#7d9bb0';
      g.fillRect(r * 0.045, -r, r * 0.025, r * 2);
    }
  },
  snow: {
    n: 90,
    v: 0.16,
    z: 0.013,
    spin: 1,
    draw(r) {
      g.beginPath();
      for (let k = 0; k < 7; k++) g.lineTo(Math.cos(k * 0.9) * r * (0.75 + 0.3 * (k % 2)), Math.sin(k * 0.9) * r * (0.75 + 0.3 * (k % 2)));
      g.fillStyle = '#ffffff';
      g.fill();
    }
  },
  petals: {
    n: 46,
    v: 0.15,
    z: 0.022,
    spin: 1,
    draw(r, i) {
      g.fillStyle = i % 3 ? '#f6b3c5' : '#e8829f';
      g.beginPath();
      g.moveTo(0, r);
      g.bezierCurveTo(-r * 0.95, r * 0.3, -r * 0.75, -r * 0.8, -r * 0.12, -r);
      g.lineTo(0, -r * 0.76);
      g.lineTo(r * 0.12, -r);
      g.bezierCurveTo(r * 0.75, -r * 0.8, r * 0.95, r * 0.3, 0, r);
      g.fill();
    }
  },
  leaves: {
    n: 34,
    v: 0.17,
    z: 0.03,
    spin: 1,
    draw(r, i) {
      g.fillStyle = ['#d9772b', '#b9472a', '#e0a53a'][i % 3];
      g.beginPath();
      g.moveTo(0, r);
      g.quadraticCurveTo(-r * 0.95, 0, 0, -r);
      g.quadraticCurveTo(r * 0.95, 0, 0, r);
      g.fill();
      g.fillStyle = '#7a3a1c';
      g.fillRect(-r * 0.04, -r * 0.6, r * 0.08, r * 1.9);
    }
  }
};
/* 这一句唱到了什么天气：{ id, t 从哪个词开始 } */
function fallIn(text, tr, W) {
  const q = picsIn(text, tr, W).find(h => WORDS[h.k][1]);
  return q ? { id: WORDS[q.k][1], t: W[q.wi].t } : null;
}
function falls(t) {
  const R = {},
    W = cv.width,
    H = cv.height,
    u = Math.min(W, H);
  /* 挨着的两句都在下雨，中间不会停 */
  for (const { fall: f, L } of world.st) {
    if (!f || t < f.t || t > L.end + 2.4) continue;
    R[f.id] = Math.max(R[f.id] || 0, clamp((t - f.t + 0.05) / 0.7) * clamp(1 - (t - L.end) / 2.4));
  }
  const T = hold12(t);
  for (const id in R) {
    const K = SKIES[id];
    for (let i = 0; i < K.n * R[id]; i++) {
      const d = rnd(i + 0.2),
        v = rnd(i) + T * K.v * (0.7 + 0.6 * d),
        p = v % 1,
        s = i + Math.floor(v) * 31;
      g.save();
      g.translate((rnd(s + 0.6) * 1.3 - p * 0.2) * W + (K.spin ? Math.sin(T * 1.3 + i) * u * 0.03 : 0), (p * 1.2 - 0.1) * H);
      g.rotate(K.spin ? T * (0.6 + rnd(i + 4)) * (i % 2 ? 1 : -1) + i : 0.16);
      if (K.spin) g.scale(0.4 + 0.6 * Math.abs(Math.cos(T * (0.9 + rnd(i + 8)) + i)), 1);
      K.draw(u * K.z * (0.55 + 0.8 * d), i);
      g.restore();
    }
  }
}
