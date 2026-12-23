/* 听唱法：每个词唱得多响、拖了多长。结果记在词上：v 大小倍数，d 实际唱了几秒，hold 比平常多拖了几秒。
   只看人声所在的频段，伴奏很响的歌会不那么准，所以幅度都收着 */
const VOICE = { off: null, soft: { size: 0.16, pull: 0.32 }, hard: { size: 0.32, pull: 0.6 } };
const voiceAt = t => {
  const B = BANDS,
    i = clamp(Math.round(t * B.fps), 0, B.n - 1) * B.N;
  let s = 0;
  for (let k = 8; k < 19; k++) s += B.d[i + k];
  return s / 11 / 255;
};
function feelVoice() {
  const K = VOICE[S.voice];
  if (!K || !BANDS) return;
  const all = [];
  for (const L of show)
    L.W.forEach((w, k) => {
      const nx = L.W[k + 1],
        lim = Math.min(nx ? nx.t : L.end, w.t + 4);
      let s = 0,
        n = 0,
        top = 0;
      for (let t = w.t; t < Math.min(lim, w.t + 0.45) || !n; t += 0.05, n++) {
        const e = voiceAt(t);
        s += e;
        top = Math.max(top, e);
      }
      w.e = s / n;
      /* 声音落下去就算唱完 */
      let z = Math.min(lim, w.t + 0.3);
      while (z < lim && voiceAt(z) > top * 0.6) z += 0.05;
      w.d = Math.max(0.1, Math.min(z, lim) - w.t);
      w.hold = Math.min(2, Math.max(0, w.d - 0.42 - 0.24 * Math.sqrt(syl(w.w))));
      all.push(w.e);
    });
  if (!all.length) return;
  all.sort((a, b) => a - b);
  const lo = all[(all.length * 0.12) | 0],
    hi_ = all[(all.length * 0.88) | 0],
    r = Math.max(0.06, hi_ - lo);
  for (const L of show) for (const w of L.W) w.v = 1 + K.size * (clamp((w.e - lo) / r) * 2 - 0.9);
}
bus.on('built', feelVoice);
