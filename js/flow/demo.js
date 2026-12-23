/* 内置示例：原创的文字和音乐 */
const DEMO = [
  ['Bring a song that you love', '带上一首你喜欢的歌', 0],
  ['Drop it in and press play', '放进来，按下播放', 0],
  ['Give each line its own row', '每一句单独占一行', 1],
  ['Leave a gap for a new scene', '空一行，就换一个画面', 1],
  ['Tap the space bar as it plays', '跟着音乐敲空格', 2],
  ['Every word will find its beat', '每个词都会找到自己的拍子', 2],
  ['Watch it once from the top', '从头再看一遍', 3],
  ['Then take your video home', '然后把视频带走', 3]
];
async function makeDemo() {
  const B = 60 / 104,
    R = 44100,
    D = B * 70,
    o = new OfflineAudioContext(2, Math.ceil(D * R), R),
    m = o.createGain();
  m.gain.value = 0.55;
  m.connect(o.destination);
  const nz = o.createBuffer(1, R * 0.3, R),
    nd = nz.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = rnd(i) * 2 - 1;
  const tone = (f, t, d, v, ty, to) => {
    const a = o.createOscillator(),
      q = o.createGain();
    a.type = ty;
    a.frequency.setValueAtTime(f, t);
    if (to) a.frequency.exponentialRampToValueAtTime(to, t + 0.12);
    q.gain.setValueAtTime(0, t);
    q.gain.linearRampToValueAtTime(v, t + 0.006);
    q.gain.exponentialRampToValueAtTime(0.001, t + d);
    a.connect(q).connect(m);
    a.start(t);
    a.stop(t + d);
  };
  const hit = (t, v, f, d) => {
    const s = o.createBufferSource(),
      h = o.createBiquadFilter(),
      q = o.createGain();
    s.buffer = nz;
    h.type = 'highpass';
    h.frequency.value = f;
    q.gain.setValueAtTime(v, t);
    q.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(h).connect(q).connect(m);
    s.start(t);
    s.stop(t + d);
  };
  const C = [
      [45, 60, 64, 67],
      [41, 60, 65, 69],
      [48, 55, 64, 67],
      [43, 59, 62, 69]
    ],
    hz = n => 440 * 2 ** ((n - 69) / 12);
  for (let b = 0; b < 68; b++) {
    const t = b * B,
      c = C[Math.floor(b / 4) % 4];
    tone(150, t, 0.25, 0.8, 'sine', 45);
    if (b % 2) hit(t, 0.35, 1500, 0.16);
    hit(t + B / 2, 0.13, 7000, 0.05);
    if (b % 4 === 0) c.slice(1).forEach(n => tone(hz(n), t, B * 3.8, 0.1, 'triangle'));
    tone(hz(c[0]), t, B * 0.8, 0.3, 'triangle');
    tone(hz(c[1 + ((b * 2 + (b >> 2)) % 3)] + 12), t + B / 2, 0.3, 0.12, 'square');
  }
  return {
    buffer: await o.startRendering(),
    lines: DEMO.map(([text, tr, sc], i) => {
      const n = toks(text).length,
        s = 4 + i * 8;
      return { text, tr, sec: sc, t: s * B, wt: Array.from({ length: n }, (_, k) => (s + k) * B), end: (s + 7.6) * B };
    })
  };
}
