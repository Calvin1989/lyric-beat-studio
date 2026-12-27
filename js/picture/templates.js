/* 像播放器那样：一边是封面或唱片，歌词在旁边往上滚，没有别的花样 */
const PLAYER_SET = {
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
};
/* 整套模板：点一下，背景、字体、出场、转场、歌词放法一起换。set 里没写的都用默认值。
   like 是歌词里有这些字就推荐它，后面的数越大越优先。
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
    ver: [['none', '雨夜窗边']]
  },
  {
    id: 'roll',
    n: '滚动歌词',
    use: '音乐分享',
    set: { mode: 'roll', cut: 'basic', voice: 'off', blend: false, burst: false, icons: false, gap: 'off', boost: 'off' },
    ver: [['none', '柔光']]
  },
  {
    id: 'ktv',
    n: 'KTV 双行',
    use: '跟唱、伴奏',
    set: { mode: 'ktv', cut: 'basic', voice: 'off', blend: false, burst: false, icons: false, moves: false, gap: 'off', boost: 'off' },
    ver: [['none', '舞会灯球']]
  },
  {
    id: 'cover',
    n: '专辑封面',
    use: '发新歌、翻唱',
    set: PLAYER_SET,
    ver: [['none', '专辑封面']]
  },
  {
    id: 'vinyl',
    like: [/老歌|旧时光|记得|从前|回忆|唱片|那年|remember|memor|yesterday|old|song|radio/i, 0.8],
    n: '黑胶唱片',
    use: '推荐一首歌',
    set: PLAYER_SET,
    ver: [['none', '黑胶唱片']]
  },
  {
    id: 'dusk',
    like: [/路|远方|夕阳|黄昏|天空|大海|风|旅|road|highway|drive|sun|summer|sky|wind|ocean|home/i, 1],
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
    like: [/爱|想你|思念|吻|温柔|信|心|love|heart|kiss|baby|darling|letter|dear/i, 0.7],
    n: '手写情书',
    use: '抒情歌',
    set: { font: 2, zh: 1, cut: 'page', boost: 'soft', burst: false, pics: 'line' },
    ver: [
      ['letter', '手写信纸'],
      ['letter', '花园']
    ],
    cho: [['marker', '花园']]
  },
  {
    id: 'ink',
    like: [/江南|青花|山水|墨|明月|故人|红尘|烟雨|长安|桃花|相思|东风|天涯|琵琶|落花|流水|青衣|一壶|古/i, 2],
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
    like: [/冲|炸|跳|燃|战|打破|money|fire|power|jump|fight|loud|run|rock/i, 0.9],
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
    like: [/霓虹|夜|酒|舞|灯|城市|neon|night|club|danc|party|city|drunk|light/i, 1],
    n: '霓虹夜色',
    use: '流行、夜晚',
    set: { cut: 'spin', boost: 'mid', pics: 'line' },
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
    'pics',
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
    let q = seen.find(y => y.kind === kind && K.filter(k => y.K.includes(k)).length >= Math.max(2, Math.min(K.length, y.K.length) * 0.5));
    if (!q) seen.push((q = { K, kind, a: A[n[kind]++ % A.length] }));
    const a = Array.isArray(q.a) ? { cb: q.a[0], style: q.a[1] } : q.a,
      st = sceneNo(a.style);
    for (const x of L) {
      for (const k of [...LINE_KEYS, 'ink']) delete x[k];
      if (cleanInk(a.ink)) x.ink = cleanInk(a.ink);
      if (comboOf(a.cb)) x.cb = a.cb;
      if (SCENES[st]) x.style = st;
      takeFx(a, x);
    }
  }
}
/* 模板补上没写的默认值，才能保证换来换去结果都一样 */
const fullSet = T => ({ ...T, set: { ...plainLook(), ...T.set } });
/* 回到自动搭配 */
function undress(P) {
  Object.assign(P, plainLook());
  P.own = null;
  for (const x of P.lines) for (const k of [...LINE_KEYS, 'ink']) delete x[k];
}
/* 按歌词推荐一套：哪套的词出现在越多句里就推荐哪套；节奏很快的偏向海报；都不像就用 none */
function suggest(L, bpm = 0, none = 'dusk') {
  let best = none,
    top = 0.02;
  for (const T of TEMPLATES) {
    if (!T.like) continue;
    const n = L.filter(x => T.like[0].test(x.text)).length / Math.max(1, L.length),
      v = n * T.like[1] + (T.id === 'poster' && bpm >= 135 ? 0.18 : 0);
    if (v > top) {
      top = v;
      best = T.id;
    }
  }
  return best;
}
