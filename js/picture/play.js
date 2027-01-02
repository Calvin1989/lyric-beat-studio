/* 字和图的互动，逐词出现时用。一句最多用一种：
   swap 图当字母，l👓k、w🌍rld、🌕亮；shoot 图把字喷出来，枪、话筒、收音机；orbit 字绕着图写一圈；face 最后那个词写在图上。
   另外唱到“掉、飞、跳、转、碎”这样的词，字自己会动，见 MOVES */
const ACTS = { swap: '图当字母', shoot: '图把字喷出来', orbit: '绕着图写一圈', face: '写在图上', none: '不互动' };
/* 能喷字的：字从它身上哪儿出来，按它的宽高算，往右、往下是正。第三个数为 1 的有头有尾，要掉头对着字 */
const MOUTHS = {
  pistol: [0.5, -0.3, 1],
  mic: [0, -0.34],
  radio: [0, -0.05],
  boombox: [0, 0.08],
  gramophone: [0.1, -0.28],
  sax: [0.36, 0.05, 1],
  tv: [-0.12, 0.05],
  telephone: [0, 0],
  camera: [0.2, 0.16],
  guitar: [0, 0.22],
  lips: [-0.2, 0.18],
  tophat: [0, -0.42],
  bottle: [0, -0.48],
  drum: [0, -0.4],
  bell: [0, 0.3],
  fire: [0, -0.3],
  boxingglove: [0, 0]
};
/* 能在上面写字的：字的正中在哪儿、最多占它多宽 */
const FACES = {
  moon: [0, 0, 0.72],
  sun: [0, 0, 0.72],
  globe: [0, 0, 0.72],
  book: [0, 0, 0.74],
  drum: [0, 0.06, 0.74],
  cloud: [0, 0.14, 0.72],
  pumpkin: [0, 0.08, 0.74],
  hotairballoon: [0, -0.2, 0.7]
};
const ROUND = new Set('moon sun globe record clock plate lemon rose sunflower daisy gerbera dahlia peony compass starfish football pizza star butterfly jellyfish eye pumpkin hotairballoon cosmos camellia'.split(' '));
/* 英文里能顶替的字母：[哪些词, 哪个字母, 用什么, 有多合适]。上面的先挑 */
const SWAP_EN = [
  [/^(look\w*|cool\w*)$/, 'oo', 'sunglasses', 6],
  [/^moon\w*$/, 'oo', 'moon', 5],
  [/^(good|food|mood|blood|soon|room|fool\w*|school|book\w*|took|shook|boots?|too|door|floor)$/, 'oo', 'coin', 3],
  [/^(love[sdr]?|loving|lovers?|rose|roses)$/, 'o', 'rose', 5],
  [/^(worlds?)$/, 'o', 'globe', 5],
  [/^(clocks?|o'clock)$/, 'o', 'clock', 5],
  [/^(songs?|records?|rock|rolling)$/, 'o', 'record', 5],
  [/^(hot|morning|tomorrow|glow\w*)$/, 'o', 'sun', 4],
  [/^(knife|knives|fight\w*|kill\w*|die[sd]?|blind|bitter)$/, 'i', 'sword', 5],
  [/^(night|nights|light|lights|shine|shining|find|tonight)$/, 'i', 'lighthouse', 3],
  [/^(oh|no|go|don't|know|hello|alone|gone|over|so|won't|home|slow|hold|stop|boy|boys|forever|for|you|your|nobody|lonely|show)$/, 'o', 'daisy lemon record plate sunflower dahlia globe', 2.4]
];
/* 中文里能顶替的字。单字的词只有几个认得出来，别的要在两个字以上的词里才换 */
const SWAP_ZH = {
  月: ['moon', 4.5],
  日: ['sun', 3],
  阳: ['sun', 4],
  星: ['star', 4.5],
  花: ['gerbera', 4],
  爱: ['rose', 4],
  心: ['rose', 2.6],
  眼: ['eye', 4],
  球: ['football', 4],
  钱: ['coin', 3.5],
  蝶: ['butterfly', 4],
  叶: ['ginkgo', 4],
  瑰: ['rose', 4],
  唇: ['lips', 3],
  灯: ['bulb', 3.5],
  伞: ['umbrella', 3.5],
  酒: ['wineglass', 3],
  云: ['cloud', 4],
  葵: ['sunflower', 4],
  火: ['fire', 3],
  钟: ['clock', 3.5]
};
const SOLO_ZH = '月星花爱心',
  /* 这些词里的字不是那个意思：火车的火不是一团火 */
  NOT_ZH = /^(火车|火箭|火锅|月台|月份|月光族|星期|日子|日记|日期|日常|日本|花费|花钱|云南|眼前|眼看|心思|酒店|钟情|爱好|球场)/;
/* 人指定的：哪个字换成哪张照片。歌词改过、对不上了就不算 */
function swapSet(s) {
  const q = S.lines[s.L.i]?.swap,
    w = q && s.L.W[q.w],
    p = q && (pickOf(q.id) || (MEDIA[q.id] && { id: q.id, n: 0 }));
  return p && w && [...w.w].slice(q.at, q.at + q.n).join('') === q.ch ? { ...q, p, own: s.pics[0]?.id === p.id, v: 9 } : null;
}
/* 这一句里哪个字母能换成图：{ w 第几个词, at 第几个字母, n 换掉几个, p 哪张照片, own 就是画里的主角, v 多合适 } */
function swapAt(s) {
  const set = swapSet(s);
  if (set) return set;
  const W = s.L.W,
    R = [],
    main = s.pics[0],
    add = (i, at, n, id, v) => {
      if (!hasCut(id)) return;
      const own = main?.id === id;
      /* 地球要用圆的那张，不要带底座的 */
      R.push({ w: i, at, n, p: id === 'globe' ? { id, n: 0 } : own ? main : { id, n: s.seed % 7 }, own, v: v + (own ? 1.5 : 0) });
    };
  W.forEach((w, i) => {
    if (!isC(w.w)) {
      const low = w.w.toLowerCase(),
        b = low.replace(/[^a-z']/g, '');
      for (const [re, ch, ids_, v] of SWAP_EN)
        if (re.test(b)) {
          const A = ids_.split(' ');
          add(i, low.indexOf(ch), ch.length, A[s.seed % A.length], v);
          break;
        }
      return;
    }
    const q = SWAP_ZH[w.w[0]];
    /* 套色印刷时，小图和周围的花草一个颜色，顶了字就认不出来；画里的主角够大，不怕 */
    if (!q || (skinNow().duo && main?.id !== q[0])) return;
    const many = w.gl || W[i + 1]?.gl;
    if (NOT_ZH.test(w.w + (W[i + 1]?.w || '') + (W[i + 2]?.w || ''))) return;
    if (many || SOLO_ZH.includes(w.w[0])) add(i, 0, 1, q[0], q[1] - (many ? 0 : 1.2));
  });
  return R.sort((a, b) => b.v - a.v)[0] || null;
}
/* 这一句能用哪几种，各有多合适 */
function actsFor(s, q = swapAt(s)) {
  const p = s.pics[0],
    n = unitsOf(s.L.W.map(w => w.w).join('')),
    parts = clumps(s.L).length;
  return {
    swap: q ? 0.3 * q.v : 0,
    shoot: p && MOUTHS[p.id] && parts > 1 ? (p.id === 'pistol' ? 4 : 1.2) : 0,
    orbit: p && ROUND.has(p.id) && n >= 8 && n <= 30 ? 0.75 : 0,
    face: p && FACES[p.id] && parts > 2 ? 0.8 : 0,
    none: 0.7
  };
}
/* 每句用哪种，按歌词定，不连着用同一种；再唱到同一句，还是一样的。人指定了就照人的 */
function dealActs() {
  const M = new Map();
  let last = '';
  for (const s of world.st) {
    if (s.kind !== 'line') continue;
    if (s.first) {
      M.set(s, M.get(s.first) || null);
      continue;
    }
    const own = S.lines[s.L.i]?.act,
      q = swapAt(s),
      can = actsFor(s, q);
    let kind = '',
      top = 0;
    if (own && can[own]) kind = own;
    else if (q && !own && S.lines[s.L.i]?.swap && swapSet(s)) kind = 'swap';
    else if (S.play)
      for (const k in can) {
        const v = can[k] * (k === last && k !== 'none' ? 0.3 : 1) * (0.5 + rnd(s.seed + k.charCodeAt(0) * 3 + k.length));
        if (v > top) {
          top = v;
          kind = k;
        }
      }
    last = kind;
    M.set(s, kind && kind !== 'none' ? { kind, ...(kind === 'swap' ? q : {}) } : null);
  }
  return M;
}
function actOf(s) {
  if (modeNow() !== 'word' || s.kind !== 'line') return null;
  const k = skinNow().n + S.play;
  if (world.actsKey !== k) Object.assign(world, { actsKey: k, acts: dealActs() });
  return world.acts.get(s) || null;
}
/* 主角在画面上的位置、大小，正中为准 */
function mainAt(s, q, X) {
  const W = cv.width,
    H = cv.height,
    b = q.H[0],
    p = s.pics[0],
    h = Math.min(b.h * H, (b.w * W) / aspectOf(p)),
    y = flatCut(p) && !q.nowhere ? H * 1.012 - h / 2 : q.air || b.mid ? b.y * H : Math.max(b.y, q.gy - 0.2) * H - h / 2;
  return { x: X + b.x * W, y, w: h * aspectOf(p), h };
}
/* 字从哪儿喷出来；要不要掉头 */
function mouthAt(s, q, X) {
  const a = mainAt(s, q, X),
    m = MOUTHS[s.pics[0].id],
    back = !!m[2] && q.H[0].x > q.B[0].x;
  return { ...a, flip: back, mx: a.x + m[0] * a.w * (back ? -1 : 1), my: a.y + m[1] * a.h };
}
/* 喷出一个词，它往后坐一下。返回 [横着挪它高的几成, 歪多少]，flip 是要不要掉头对着字 */
function kickOf(s, q, t) {
  if (actOf(s)?.kind !== 'shoot') return [0, 0];
  const d = q.H[0].x < q.B[0].x ? -1 : 1;
  let a = 9;
  for (const p of groupsOf(s)) if (p[0].t <= t) a = t - p[0].t;
  const k = Math.exp(-a * 9);
  return Object.assign([0.07 * k * d, 0.16 * k * d * Math.cos(a * 16)], { flip: !!MOUTHS[s.pics[0].id][2] && d > 0 });
}
/* 喷出来的一瞬间，口子上闪一下 */
function drawFlash(x, y, u, a, sd) {
  if (a < 0 || a > 0.16) return;
  const k = a / 0.16;
  g.save();
  g.translate(x, y);
  g.globalAlpha *= 1 - k * k;
  g.strokeStyle = '#ffe9a8';
  g.lineCap = 'round';
  g.lineWidth = u * 0.012 * (1 - 0.5 * k);
  for (let i = 0; i < 9; i++) {
    const v = (i / 9) * 6.283 + rnd(sd + i) * 0.4,
      r = u * (0.03 + 0.07 * k),
      e = r + u * (0.02 + 0.03 * rnd(sd + i * 3));
    g.beginPath();
    g.moveTo(Math.cos(v) * r, Math.sin(v) * r);
    g.lineTo(Math.cos(v) * e, Math.sin(v) * e);
    g.stroke();
  }
  g.restore();
}
/* 按意思动。[怎么动, 中文, 英文] */
const MOVES = [
  ['cut', /[碎裂断切剪砍]/, /^(cut\w*|break\w*|broken|broke|crack\w*|split|tear|torn|knife|heartbreak\w*)$/],
  ['fall', /[掉落坠跌摔沉]/, /^(fall\w*|fell|drop\w*|down|sink\w*)$/],
  ['fly', /[飞飘漂升浮]/, /^(fly\w*|flew|float\w*|high|higher|up|rise)$/],
  ['jump', /[跳舞蹦]/, /^(danc\w*|jump\w*|bounc\w*|party|groove)$/],
  ['shake', /[抖颤震冷怕疯]/, /^(shak\w*|cold|scared|crazy|tremble|shiver\w*)$/],
  ['spin', /[转旋]/, /^(turn\w*|spin\w*|round|around|roll\w*)$/],
  ['run', /[跑冲追奔]/, /^(run\w*|chas\w*|fast|faster|rush\w*|hurry)$/]
];
const moveOf = p => {
  const t = p.map(w => w.w).join(' ');
  return S.play ? MOVES.find(([, c, e]) => c.test(t) || p.some(w => e.test(w.w.toLowerCase().replace(/[^a-z]/g, ''))))?.[0] : undefined;
};
/* 一个字母该怎么动。a 是这组词唱完多久，i 第几个字母，z 字号。返回 [x, y, 歪多少] */
function moved(kind, a, i, z, t) {
  if (a < 0) return [0, 0, 0];
  const on = ease(clamp(a / 0.4));
  if (kind === 'fall') {
    const k = clamp((a - 0.12 - i * 0.06) / 0.5),
      b = k < 0.55 ? (k / 0.55) ** 2 : 1 - 0.28 * Math.sin(((k - 0.55) / 0.45) * Math.PI);
    return [0, z * 0.3 * b, 0.3 * b * (i % 2 ? 1 : -1) * (0.5 + rnd(i * 7))];
  }
  if (kind === 'fly') return [0, -z * on * (0.14 + 0.07 * Math.sin(t * 2.4 - i * 0.8)), on * 0.06 * Math.sin(t * 1.9 - i)];
  if (kind === 'jump') return [0, -z * on * 0.2 * Math.abs(Math.sin((pen.beat.x + i * 0.18) * Math.PI)), 0];
  if (kind === 'shake') {
    const k = z * 0.022 * (0.35 + Math.exp(-a * 1.1));
    return [k * Math.sin(t * 37 + i * 5), k * Math.sin(t * 43 + i * 9), 0.03 * Math.sin(t * 31 + i * 3)];
  }
  if (kind === 'spin') return [0, 0, 6.283 * ease(clamp((a - 0.1 - i * 0.07) / 0.6))];
  return [0, 0, 0];
}
