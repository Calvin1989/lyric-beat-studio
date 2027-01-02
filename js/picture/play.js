/* 字和图的互动，逐词出现时用。一句最多用一种：
   swap 图当字母，l👓k、w🌍rld、🌕亮；shoot 图把字喷出来，枪、话筒、收音机；orbit 字绕着图写一圈；face 最后那个词写在图上；
   sign 整句写在一样东西上，路牌、车票、黑板、磁带（signs.js）。
   另外唱到“掉、飞、等、忘、远”这样的词，字自己会演，见 MOVES */
const ACTS = { swap: '图当字母', shoot: '图把字喷出来', orbit: '绕着图写一圈', face: '写在图上', sign: '写在路牌、车票这些东西上', none: '不互动' };
/* 能喷字的：字从它身上哪儿出来，按它的宽高算，往右、往下是正。第三个数为 1 的有头有尾，要掉头对着字 */
const MOUTHS = {
  pistol: [0.5, -0.3, 1],
  mic: [0, -0.34],
  radio: [0, -0.05],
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
  typewriter: [0, -0.36],
  teapot: [-0.42, -0.1],
  suitcase: [0, -0.3],
  perfume: [0, -0.46],
  headphones: [0, 0.2],
  boombox: [0, 0.08],
  trophy: [0, -0.36],
  boxingglove: [0, 0]
};
const ROUND = new Set('moon sun globe record clock plate lemon rose sunflower daisy gerbera dahlia peony compass starfish football pizza star butterfly jellyfish eye pumpkin hotairballoon cosmos camellia'.split(' '));
/* 长得像哪个字母的。没有上面那样现成的词，就看主角和这首歌的道具里有没有像的 */
const LIKE = {
  o: ROUND,
  i: new Set('candle sword feather bottle streetlight lighthouse rocket lollipop guitar column giraffe umbrella bulb'.split(' ')),
  l: new Set('candle sword feather streetlight lighthouse column'.split(' ')),
  x: new Set(['scissors']),
  y: new Set(['wineglass']),
  a: new Set(['tent', 'christmastree']),
  s: new Set(['swan']),
  u: new Set(['teacup']),
  t: new Set(['palm'])
};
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
/* 中文里能顶替的字。单字的词只有几个认得出来，别的要在两个字以上的词里才换。
   爱、心不换：换成一朵玫瑰，看的人读不出来。要换可以自己指定 */
const SWAP_ZH = {
  月: ['moon', 4.5],
  日: ['sun', 3],
  阳: ['sun', 4],
  星: ['star', 4.5],
  花: ['gerbera', 4],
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
  钟: ['clock', 3.5],
  鱼: ['fish', 4],
  鸟: ['bird', 4],
  马: ['horse', 3.5],
  猫: ['cat', 4],
  狗: ['dog', 4],
  鹿: ['deer', 4],
  书: ['book', 3.5],
  门: ['door', 3.5],
  窗: ['window', 4],
  船: ['sailboat', 4],
  山: ['mountain', 4],
  刀: ['sword', 3.5],
  茶: ['teacup', 3.5],
  鼓: ['drum', 3.5],
  铃: ['bell', 3.5],
  锁: ['lock', 4],
  镜: ['mirror', 3.5],
  糖: ['lollipop', 3.5],
  羽: ['feather', 4],
  烛: ['candle', 4],
  帽: ['hat', 3.5],
  鞋: ['sneaker', 3.5],
  琴: ['guitar', 3],
  树: ['palm', 3]
};
const SOLO_ZH = '月星花',
  /* 这些词里的字不是那个意思：火车的火不是一团火 */
  NOT_ZH = /^(灯笼|灯塔|火车|火箭|火锅|车站|马上|马路|门口|书包|狗屁|鱼贯|山河|江山|琴键|月台|月份|月光族|星期|日子|日记|日期|日常|日本|花费|花钱|云南|眼前|眼看|心思|酒店|钟情|爱好|球场)/;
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
      R.push({ w: i, at, n, p: isHero({ id }) ? world.hero : id === 'globe' ? { id, n: 0 } : own ? main : { id, n: s.seed % 7 }, own, v: v + (own ? 1.5 : 0) + (isHero({ id }) ? 1 : 0) });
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
      /* 主角、道具里有长得像的，就让它去当字母。太短、太长的词换了就认不出来 */
      if (b.length > 2 && b.length < 9)
        for (const id of [world.hero?.id, ...world.props])
          for (const ch in LIKE)
            if (LIKE[ch].has(id) && low.includes(ch) && !low.includes(ch + ch)) {
              add(i, low.indexOf(ch), 1, id, id === world.hero?.id ? 3.4 : 2.6);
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
function actsFor(s, q = swapAt(s), g_ = signFor(s)) {
  const p = s.pics[0],
    n = unitsOf(s.L.W.map(w => w.w).join('')),
    parts = clumps(s.L).length;
  return {
    swap: q ? 0.3 * q.v : 0,
    shoot: p && MOUTHS[p.id] && parts > 1 ? (p.id === 'pistol' ? 4 : 1) : 0,
    orbit: p && ROUND.has(p.id) && n >= 8 && n <= 30 ? 0.75 : 0,
    face: p && faceOf(p) && parts > 2 ? 1 : 0,
    /* 有词能自己演的，先让它演 */
    sign: g_ ? (g_.hit ? 1.25 : 0.42) * (S.play && actorIn(clumps(s.L)) ? 0.55 : 1) : 0,
    none: 0.4
  };
}
/* 每句用哪种，按歌词定，不连着用同一种，同一句再唱到也换一种；写在东西上的，那样东西也换；同一张图别老当字母。人指定了就照人的 */
function dealActs() {
  const M = new Map(),
    done = {},
    signs = [],
    used = {};
  let last = '';
  for (const s of world.st) {
    if (s.kind !== 'line') continue;
    if (s.first) {
      M.set(s, M.get(s.first) || null);
      continue;
    }
    const x = S.lines[s.L.i],
      own = x?.act,
      had = (done[keyOf(x.text)] ??= []),
      q = swapAt(s),
      g_ = signFor(s, [...signs.slice(-5), ...had.map(v => v.split(':')[1])]),
      can = actsFor(s, q, g_);
    let kind = '',
      top = 0;
    if (own && can[own]) kind = own;
    else if (q && !own && x?.swap && swapSet(s)) kind = 'swap';
    else if (S.play)
      for (const k in can) {
        const v = can[k] * (k === 'swap' && q && !isHero(q.p) ? 0.45 ** (used[q.p.id] || 0) : 1) * (k === last && k !== 'none' ? 0.3 : 1) * (S.vary && had.some(h => h.split(':')[0] === k) ? (k === 'sign' ? 0.6 : 0.2) : 1) * (0.5 + rnd(s.seed + k.charCodeAt(0) * 3 + k.length));
        if (v > top) {
          top = v;
          kind = k;
        }
      }
    last = kind;
    had.push(kind + ':' + (kind === 'sign' ? g_.k : ''));
    if (kind === 'sign') signs.push(g_.k);
    if (kind === 'swap') used[q.p.id] = (used[q.p.id] || 0) + 1;
    M.set(s, kind && kind !== 'none' ? { kind, ...(kind === 'swap' ? q : {}), ...(kind === 'sign' ? { sign: g_.k } : {}) } : null);
  }
  return M;
}
function actOf(s) {
  if (modeNow() !== 'word' || s.kind !== 'line') return null;
  const k = skinNow().n + S.play + S.vary;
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
/* 字自己演出这个词的意思，专给没有东西可贴的词。[怎么演, 中文, 英文]，上面的先认 */
const MOVES = [
  ['flip', /颠倒|倒[回着转流]|反[过着转]|翻[转过来]/, /^(upside|reverse\w*|backwards?|flip\w*)$/],
  ['hide', /[藏躲]|秘密|偷偷|背后|掩/, /^(hid\w*|secrets?|behind)$/],
  ['erase', /[忘抹擦]|消失|不见|散去/, /^(forget\w*|forgot\w*|eras\w*|disappear\w*|gone|fad\w*|vanish\w*)$/],
  ['echo', /重复|反复|一遍|一次次|又一|总是|永远|再次|再一|回[响声荡]|循环/, /^(again|repeat\w*|always|forever|echo\w*)$/],
  ['hollow', /空[荡虚洞白着]|虚|透明|没有|假装|幻/, /^(empty|hollow|nothing|nobody|fake|ghosts?|pretend\w*)$/],
  ['hug', /[抱拥牵]|依偎|一起|靠近|紧/, /^(hug\w*|hold\w*|together|closer?|tight)$/],
  ['part', /分[开手离别]|离别|两边|各自/, /^(apart|separat\w*|divided)$/],
  ['far', /远|离开|天边|天涯/, /^(far|away|distan\w*|leav\w*|goodbye)$/],
  ['near', /长大|变大|越来越|走近|接近|来临/, /^(coming|grow\w*|grew|bigger|near\w*)$/],
  ['wait', /(?<!平)等(?!于)|钟|时间|分秒|小时|倒数/, /^(wait\w*|time|clocks?|hours?|minutes?|seconds?)$/],
  ['loud', /[喊吼]|大声|尖叫/, /^(scream\w*|shout\w*|loud\w*|yell\w*)$/],
  ['cut', /[碎裂切剪砍]|(?<![不判])断(?!桥)/, /^(cut\w*|break\w*|broken|broke|crack\w*|split|tear|torn|knife|heartbreak\w*)$/],
  ['fall', /[坠跌摔]|(?<![忘花丢吃除])掉|(?<![角部村])落|沉(?!默)/, /^(fall\w*|fell|drop\w*|down|sink\w*)$/],
  ['fly', /[飞飘升浮]|漂(?!亮)/, /^(fly\w*|flew|float\w*|high|higher|up|rise)$/],
  ['climb', /[爬攀]|一步|台阶/, /^(climb\w*|steps?|stairs?)$/],
  ['jump', /(?<!心)跳|[舞蹦]/, /^(danc\w*|jump\w*|bounc\w*|party|groove)$/],
  ['drip', /[哭泪融流汗]|大雨|下雨/, /^(cry\w*|cried|tears?|rain\w*|melt\w*|drip\w*|bleed\w*)$/],
  ['burn', /[燃烧烫]|火(?![车箭锅])|(?<!亲)热(?![闹爱情])/, /^(burn\w*|fire|hot|flames?|heat)$/],
  ['freeze', /[冷冰冻寒]/, /^(cold|ice|freez\w*|frozen)$/],
  ['shake', /[抖颤震怕疯慌]/, /^(shak\w*|scared|crazy|trembl\w*|shiver\w*|afraid)$/],
  ['spin', /[转旋]/, /^(turn\w*|spin\w*|round|around|roll\w*)$/],
  ['run', /[跑冲追奔]/, /^(run\w*|chas\w*|fast|faster|rush\w*|hurry)$/],
  ['sway', /[醉晃摇晕]/, /^(drunk|sway\w*|swing\w*|rock\w*|dizzy|drift\w*)$/],
  ['press', /[压累]|沉重|负担|疲惫/, /^(heavy|pressure|tired|weight)$/],
  ['shrink', /渺小|微弱|轻声|悄悄|小小/, /^(small|little|tiny|whisper\w*|quiet\w*)$/],
  ['dark', /[黑暗]|影子/, /^(dark\w*|black|shadows?|midnight)$/],
  ['glow', /(?<![时目风])光|(?<!漂)亮|[闪耀灯]/, /^(lights?|shin\w*|bright\w*|glow\w*|spark\w*|neon)$/],
  ['wave', /[海浪风]|水面|河/, /^(sea|ocean|waves?|wind|river|breeze)$/],
  ['beat', /心跳|心动|[爱心]|喜欢/, /^(hearts?|heartbeat|love|loved|loving|beat\w*)$/]
];
const moveRank = p => {
    const t = p.map(w => w.w).join(' ').replace(/(?<=[^\x00-\x7f]) (?=[^\x00-\x7f])/g, '');
    return MOVES.findIndex(([, c, e]) => c.test(t) || p.some(w => e.test(w.w.toLowerCase().replace(/[^a-z]/g, ''))));
  },
  moveOf = p => (S.play ? MOVES[moveRank(p)]?.[0] : undefined);
/* 一句里只让一个词演，不然满屏都在动：取最先认出来的那种 */
function actorIn(G) {
  const A = S.play ? G.map(p => [moveRank(p), p]).filter(q => q[0] >= 0).sort((a, b) => a[0] - b[0]) : [];
  return A[0] && { p: A[0][1], kind: MOVES[A[0][0]][0] };
}
/* 一个字母该怎么动。a 是这组词唱完多久，i 第几个字母，n 一共几个，z 字号。返回 [x, y, 歪多少, 横着多大, 竖着多大, 多浓] */
function moved(kind, a, i, z, t, n = 1) {
  const no = [0, 0, 0, 1, 1, 1];
  if (a < 0) return no;
  const on = ease(clamp(a / 0.4)),
    off = i - (n - 1) / 2,
    beat = pen.beat.p || 0;
  switch (kind) {
    case 'fall': {
      const k = clamp((a - 0.12 - i * 0.06) / 0.5),
        b = k < 0.55 ? (k / 0.55) ** 2 : 1 - 0.28 * Math.sin(((k - 0.55) / 0.45) * Math.PI);
      return [0, z * 0.3 * b, 0.3 * b * (i % 2 ? 1 : -1) * (0.5 + rnd(i * 7)), 1, 1, 1];
    }
    case 'fly':
      return [0, -z * on * (0.14 + 0.07 * Math.sin(t * 2.4 - i * 0.8)), on * 0.06 * Math.sin(t * 1.9 - i), 1, 1, 1];
    case 'jump':
      return [0, -z * on * 0.2 * Math.abs(Math.sin((pen.beat.x + i * 0.18) * Math.PI)), 0, 1, 1, 1];
    case 'shake': {
      const k = z * 0.022 * (0.35 + Math.exp(-a * 1.1));
      return [k * Math.sin(t * 37 + i * 5), k * Math.sin(t * 43 + i * 9), 0.03 * Math.sin(t * 31 + i * 3), 1, 1, 1];
    }
    case 'spin':
      return [0, 0, 6.283 * ease(clamp((a - 0.1 - i * 0.07) / 0.6)), 1, 1, 1];
    /* 一个个翻成头朝下 */
    case 'flip':
      return [0, 0, Math.PI * ease(clamp((a - 0.25 - (n - 1 - i) * 0.12) / 0.45)), 1, 1, 1];
    /* 越往后越小，往远处退 */
    case 'far': {
      const k = 1 - on * 0.55 * ((i + 1) / n);
      return [-z * on * 0.16 * i, -z * on * 0.16 * (i + 1) * (1 - 0.3 * (i / n)), 0, k, k, 1];
    }
    case 'near': {
      const k = 1 + on * 0.45 * ((i + 0.5) / n) - 0.12 * on;
      return [z * on * 0.1 * off, 0, 0, k, k, 1];
    }
    case 'hug':
      return [-z * 0.13 * off * on * (1 + 0.25 * Math.sin(Math.min(a, 0.9) * 14) * Math.exp(-a * 4)), 0, -0.13 * Math.sign(off) * on, 1, 1, 1];
    case 'part':
      return [z * 0.2 * off * on, 0, 0.05 * off * on, 1, 1, 1];
    /* 跟着秒针左一下右一下 */
    case 'wait':
      return [0, 0, 0.11 * on * (Math.floor(t * 2) % 2 ? 1 : -1) * (1 - Math.exp(-((t * 2) % 1) * 12)), 1, 1, 1];
    case 'loud': {
      const k = 1 + 0.28 * on * Math.exp(-((a * 1.6) % 1) * 3);
      return [z * 0.07 * off * (k - 1) * 4, (rnd(Math.floor(t * 20) + i) - 0.5) * z * 0.05, 0, k, k, 1];
    }
    case 'climb':
      return [0, z * 0.16 * (n - 1) * 0.5 - z * 0.16 * i * on, 0, 1, 1, 1];
    case 'drip':
      return [0, z * 0.05 * on * Math.sin(i * 1.9), 0, 1, 1 + 0.16 * on * rnd(i * 5 + 1), 1];
    case 'burn':
      return [Math.sin(t * 9 + i * 2) * z * 0.014 * on, -Math.abs(Math.sin(t * 7 + i)) * z * 0.03 * on, 0, 1, 1 + 0.07 * on * Math.sin(t * 11 + i * 3), 1];
    case 'freeze':
      return [(a < 0.7 ? Math.sin(t * 50 + i * 4) : 0) * z * 0.012, 0, 0, 1, 1, 1];
    case 'sway':
      return [z * 0.09 * on * Math.sin(t * 1.9), 0, 0.17 * on * Math.sin(t * 1.9 - i * 0.4), 1, 1, 1];
    case 'press': {
      const k = ease(clamp((a - 0.1) / 0.22));
      return [z * 0.07 * off * k, z * 0.14 * k, 0, 1 + 0.16 * k, 1 - 0.32 * k, 1];
    }
    case 'shrink': {
      const k = 1 - 0.42 * ease(clamp(a / 0.8));
      return [-z * off * (1 - k) * 0.95, 0, 0, k, k, 1];
    }
    case 'dark':
      return [0, 0, 0, 1, 1, 1 - 0.5 * on * (0.5 + 0.5 * Math.sin(t * 2.1 - i * 0.5))];
    case 'glow':
      return [0, 0, 0, 1 + 0.05 * beat, 1 + 0.05 * beat, a < 0.5 && Math.floor(a * 22 + i) % 3 === 0 ? 0.35 : 1];
    case 'wave':
      return [0, z * 0.13 * on * Math.sin(t * 2.6 - i * 0.75), 0.1 * on * Math.cos(t * 2.6 - i * 0.75), 1, 1, 1];
    case 'beat': {
      const k = 1 + 0.13 * on * beat;
      return [z * off * (k - 1) * 0.9, 0, 0, k, k, 1];
    }
    /* 躲在纸后面，探一下头，再探出来 */
    case 'hide':
      return [0, z * 0.42 * on * (0.5 + 0.5 * Math.cos(Math.min(a, 2.6) * 2.4 + i * 0.25)) * (a < 2.6 ? 1 : 0), 0, 1, 1, 1];
  }
  return no;
}
/* 垫在字后面的：钟面、灯光、重影、倒影。r 是这一行，o 是剪字用的料 */
function actUnder(r, a, t, o, row) {
  if (a < 0) return;
  const z = r.z,
    on = ease(clamp(a / 0.35)),
    K = skinNow();
  if (r.move === 'wait') {
    /* 头一个字后面是一块钟面，秒针一格一格走 */
    const x = r.L[0].x,
      R = z * 0.68 * popStep(a);
    castOn(z * 2);
    g.fillStyle = K.rim;
    disc(x, 0, R);
    castOff();
    g.fillStyle = K.paper;
    disc(x, 0, R * 0.92);
    g.strokeStyle = g.fillStyle = K.ink[0];
    for (let i = 0; i < 12; i++) {
      g.save();
      g.translate(x, 0);
      g.rotate((i * Math.PI) / 6);
      g.fillRect(-R * 0.018, -R * 0.86, R * 0.036, R * (i % 3 ? 0.07 : 0.14));
      g.restore();
    }
    const q = (Math.floor(t * 2) + ease(clamp(((t * 2) % 1) * 5))) * (Math.PI / 6);
    for (const [v, l, w, c] of [[q / 12, 0.55, 0.05, K.ink[0]], [q, 0.8, 0.028, K.ink[1]]]) {
      g.save();
      g.translate(x, 0);
      g.rotate(v);
      g.fillStyle = c;
      g.fillRect((-R * w) / 2, -R * l, R * w, R * (l + 0.12));
      g.restore();
    }
  }
  if (r.move === 'glow' || r.move === 'burn') {
    const hot = r.move === 'burn',
      k = on * (hot ? 0.8 + 0.2 * Math.sin(t * 13) : 0.75 + 0.25 * (pen.beat.p || 0)),
      c = isDuo() ? K.cut[1][1] : hot ? '#ff7a2e' : '#ffe7a0';
    g.save();
    g.scale(1, Math.min(1, (z * 1.9) / Math.max(1, r.w)));
    const R = r.w * 0.62 + z * 0.6,
      G = g.createRadialGradient(0, 0, 0, 0, 0, R);
    G.addColorStop(0, c + 'cc');
    G.addColorStop(0.5, c + '55');
    G.addColorStop(1, c + '00');
    g.globalAlpha *= k;
    g.fillStyle = G;
    disc(0, 0, R);
    g.restore();
  }
  if (r.move === 'echo')
    for (let i = 3; i > 0; i--) {
      const k = ease(clamp((a - i * 0.12) / 0.3));
      if (!k) continue;
      g.save();
      g.globalAlpha *= 0.52 - i * 0.12;
      g.translate(i * z * 0.11 * k, -i * z * 0.17 * k);
      row();
      g.restore();
    }
  if (r.move === 'dark') {
    g.save();
    g.globalAlpha *= 0.3 * on;
    g.transform(1, 0, -0.6, -0.5, 0, z * 0.62);
    row();
    g.restore();
  }
}
/* 盖在字前面的：橡皮擦过去、藏它的那张纸、滴下来的水、冰碴、火星 */
function actOver(r, a, t, o, sd) {
  if (a < 0) return;
  const z = r.z,
    w = r.w / 2,
    K = skinNow(),
    u = Math.min(cv.width, cv.height);
  if (r.move === 'erase') {
    const k = clamp((a - 0.25) / 0.9);
    if (k > 0 && k < 1) {
      g.save();
      g.translate(-w - z * 0.3 + (r.w + z * 0.6) * k, Math.sin(k * 34) * z * 0.28);
      g.rotate(-0.35);
      sprite('eraser', z * 0.9, z * 0.5, () => {
        cardOn(boxPath(z * 0.84, z * 0.42, z * 0.06), isDuo() ? K.band : '#e98a93', u);
        g.fillStyle = isDuo() ? K.ink[0] : '#4b76a8';
        g.fillRect(-z * 0.05, -z * 0.21, z * 0.47, z * 0.42);
      });
      g.restore();
    }
  }
  if (r.move === 'hide') {
    g.save();
    g.translate(0, z * 0.6);
    const q = popStep(a);
    g.scale(q, q);
    sprite('hide' + K.band, r.w + z * 0.9, z * 0.62, () => cardOn(tornOf((r.w + z * 0.7) / 2, z * 0.25, 5, z * 0.09), K.band, u));
    g.restore();
  }
  if (r.move === 'drip') {
    g.fillStyle = o.col;
    g.strokeStyle = isLight(o.col) ? '#33271f' : K.rim;
    g.lineWidth = z * 0.035;
    r.L.forEach((l, i) => {
      for (const j of [0, 1]) {
        const v = ((a * 0.75 + rnd(sd + i * 7 + j * 3)) % 1) ** 1.6,
          x = l.x + (rnd(sd + i * 5 + j) - 0.5) * z * 0.5,
          y = z * 0.46 + v * z * 1.05,
          s = z * 0.075 * (1 - v * 0.4);
        if (a < rnd(sd + i + j) * 0.8) continue;
        g.save();
        g.globalAlpha *= 1 - v * v;
        g.beginPath();
        g.moveTo(x, y - s * 1.9);
        g.bezierCurveTo(x + s * 1.2, y - s * 0.2, x + s, y + s, x, y + s);
        g.bezierCurveTo(x - s, y + s, x - s * 1.2, y - s * 0.2, x, y - s * 1.9);
        g.stroke();
        g.fill();
        g.restore();
      }
    });
  }
  if (r.move === 'freeze') {
    const k = ease(clamp(a / 0.6));
    g.fillStyle = isDuo() ? K.paper : '#dff3fb';
    g.strokeStyle = isDuo() ? K.ink[0] : '#7fb4cc';
    g.lineWidth = z * 0.018;
    for (let i = 0, x = -w; x < w; x += z * 0.15, i++) {
      const h = z * (0.1 + 0.26 * rnd(sd + i * 3)) * k;
      g.beginPath();
      g.moveTo(x, z * 0.42);
      g.lineTo(x + z * 0.13, z * 0.42);
      g.lineTo(x + z * 0.065, z * 0.42 + h);
      g.closePath();
      g.fill();
      g.stroke();
    }
  }
  if (r.move === 'burn')
    for (let i = 0; i < 12; i++) {
      const v = (a * 0.8 + rnd(sd + i)) % 1;
      g.save();
      g.globalAlpha *= (1 - v) * clamp(a * 2);
      g.fillStyle = isDuo() ? K.cut[1][1] : i % 2 ? '#ffd25c' : '#ff8a3a';
      disc((rnd(sd + i * 3) - 0.5) * r.w + Math.sin(t * 3 + i) * z * 0.07, z * 0.3 - v * z * 1.5, z * 0.035 * (1 - v * 0.6));
      g.restore();
    }
  if (r.move === 'loud') {
    const v = (a * 1.6) % 1;
    g.save();
    g.globalAlpha *= 1 - v;
    g.strokeStyle = K.rim;
    g.lineCap = 'round';
    g.lineWidth = z * 0.05;
    for (const d of [-1, 1])
      for (const q of [-0.5, 0, 0.5]) {
        const x = d * (w + z * (0.2 + 0.25 * v));
        g.beginPath();
        g.moveTo(x, q * z * 0.7);
        g.lineTo(x + d * z * 0.26, q * z * 1.15);
        g.stroke();
      }
    g.restore();
  }
}
