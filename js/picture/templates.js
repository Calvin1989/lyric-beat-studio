/* 整套模板：点一下，背景、字体、出场、转场、歌词放法一起换。set 里没写的都用默认值。
   ver 是主歌用的，cho 是副歌用的，每项是 [一键花样, 背景]，有几项就几段轮着用。想加一套，照着写一条。
   “我的风格”存下来的也是这个样子，只是背景记的是编号 */
const TEMPLATES = [
  {
    id: 'film',
    n: '简洁字幕',
    use: '翻唱、自己拍的视频',
    set: {
      mode: 'sub',
      cut: 'basic',
      voice: 'off',
      blend: false,
      burst: false,
      icons: false,
      moves: false,
      gap: 'off',
      boost: 'off'
    },
    ver: [['none', '柔光']]
  },
  {
    id: 'roll',
    n: '滚动歌词',
    use: '音乐分享',
    set: { mode: 'roll', cut: 'basic', voice: 'off', blend: false, burst: false, icons: false, gap: 'off', boost: 'off' },
    ver: [['none', '柔光']]
  },
  {
    id: 'vinyl',
    n: '黑胶唱片',
    use: '推荐一首歌',
    set: {
      mode: 'left',
      bar: 'time',
      cut: 'basic',
      voice: 'off',
      blend: false,
      burst: false,
      icons: false,
      gap: 'off',
      card: 'off',
      boost: 'off'
    },
    ver: [['none', '黑胶唱片']]
  },
  {
    id: 'dusk',
    n: '日落旅途',
    use: '民谣、公路歌',
    set: { cut: 'page', voice: 'soft', boost: 'soft', burst: false, icons: false },
    ver: [
      ['letter', '黄昏公路'],
      ['ocean', '海边']
    ],
    cho: [['dust', '黄昏公路']]
  },
  {
    id: 'love',
    n: '手写情书',
    use: '抒情歌',
    set: { font: 2, zh: 1, cut: 'page', boost: 'soft', burst: false },
    ver: [
      ['letter', '手写信纸'],
      ['letter', '花园']
    ],
    cho: [['marker', '花园']]
  },
  {
    id: 'ink',
    n: '水墨国风',
    use: '古风歌',
    set: { zh: 3, cut: 'ink', boost: 'soft', burst: false, icons: false },
    ver: [
      ['maobi', '水墨山水'],
      ['mail', '竖格信笺']
    ],
    cho: [['stamp', '水墨山水']]
  },
  {
    id: 'poster',
    n: '节奏海报',
    use: '说唱、电子',
    set: { font: 0, cut: 'tear', voice: 'hard', boost: 'hard', icons: false },
    ver: [
      ['poster', '撞色大字'],
      ['block3d', '花砖相框']
    ],
    cho: [['echo', '撞色大字']]
  },
  {
    id: 'neon',
    n: '霓虹夜色',
    use: '流行、夜晚',
    set: { cut: 'spin', boost: 'mid' },
    ver: [
      ['neon', '霓虹招牌'],
      ['glitch', '城市夜景']
    ],
    cho: [['neon', '舞会灯球']]
  }
];
/* 一整套样子包括哪几项。译文、水印、片尾文字这些跟着歌走，套模板时不动 */
const LOOK_KEYS = [
    'theme',
    'font',
    'zh',
    'boost',
    'blend',
    'cut',
    'burst',
    'voice',
    'icons',
    'moves',
    'gap',
    'card',
    'mode',
    'ink',
    'spec',
    'bar',
    'deco'
  ],
  LINE_KEYS = ['cb', 'mo', 'lk', 'ly', 'style'];
const plainLook = () => {
  const B = blank(),
    o = {};
  for (const k of LOOK_KEYS) o[k] = B[k];
  return o;
};
const sceneNo = v => (typeof v === 'number' ? v : SCENES.findIndex(s => s.n === v));
/* 把一套样子穿到项目 P 上。歌词重复的段落用同一个样子 */
function dressUp(P, o) {
  for (const k in o.set) if (o.set[k] !== undefined && k in P) P[k] = structuredClone(o.set[k]);
  if (!THEMES.some(t => t.id === P.theme)) P.theme = '';
  if (P.font != null && !F[P.font]) P.font = null;
  if (!ZH[P.zh]) P.zh = 0;
  P.own = null;
  const seen = [],
    n = { cho: 0, ver: 0 },
    O = { cho: o.cho || [], ver: o.ver || [] };
  for (const id of new Set(P.lines.map(x => x.sec))) {
    const L = P.lines.filter(x => x.sec === id),
      K = L.map(x => keyOf(x.text)).filter(Boolean),
      kind = (L[0].cho && O.cho.length) || !O.ver.length ? 'cho' : 'ver',
      A = O[kind];
    if (!A.length) continue;
    let q = seen.find(
      y => y.kind === kind && K.filter(k => y.K.includes(k)).length >= Math.max(2, Math.min(K.length, y.K.length) * 0.5)
    );
    if (!q) seen.push((q = { K, kind, a: A[n[kind]++ % A.length] }));
    const a = Array.isArray(q.a) ? { cb: q.a[0], style: q.a[1] } : q.a,
      st = sceneNo(a.style);
    for (const x of L) {
      for (const k of LINE_KEYS) delete x[k];
      if (comboOf(a.cb)) x.cb = a.cb;
      if (SCENES[st]) x.style = st;
      for (const [k, T] of [
        ['mo', MOTIONS],
        ['lk', LOOKS],
        ['ly', LAYOUTS]
      ])
        if (Object.hasOwn(T, a[k] || '')) x[k] = a[k];
    }
  }
}
/* 模板补上没写的默认值，才能保证换来换去结果都一样 */
const fullSet = T => ({ ...T, set: { ...plainLook(), ...T.set } });
/* 回到自动搭配 */
function undress(P) {
  Object.assign(P, plainLook());
  P.own = null;
  for (const x of P.lines) for (const k of LINE_KEYS) delete x[k];
}
