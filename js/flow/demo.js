/* 内置示例：原创的文字和音乐 */
const DEMO = [
  ['The cat has taken my guitar', '猫拿走了我的吉他', 0],
  ['The dog is driving in my car', '狗开着我的车出门了', 0],
  ['A yellow bird is on the telephone', '黄色的小鸟在打电话', 1],
  ['The lion rides the train alone', '狮子一个人坐火车', 1],
  ['The moon fell in my coffee cup', '月亮掉进了我的咖啡杯', 2],
  ['An elephant is waking up', '大象刚刚睡醒', 2],
  ['So cut it out and paste it down', '剪下来，再贴上去', 3],
  ['And send a flower to your town', '寄一朵花到你的城市', 3]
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
