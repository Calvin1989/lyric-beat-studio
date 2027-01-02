/* 一首歌的班底：一个主角，几样反复出现的道具。
   主角从头到尾都在：这一句戴在猫脸上，下一句顶替一个字母，再下一句挂在绳子上，镜头换地方时也是它带路。
   没唱到具体东西的句子，只在这几样道具里挑，不再满世界找；两首歌的班底不一样，就不会撞 */
/* 主角怎么待着：wear 戴在眼睛上，hat 扣在头上，hang 用绳子吊着，land 停在头顶上，drift 在旁边飘着；没写的就站在旁边地上 */
const HOLDS = {
    wear: 'sunglasses',
    hat: 'tophat hat crown headphones',
    hang: 'pocketwatch key lantern bell bulb cage lock ring',
    land: 'butterfly moth bird rose star feather crow hummingbird swallow strawberry cherry ladybug dragonfly parrot gull pigeon bee owl',
    drift: 'balloon hotairballoon moon cloud jellyfish rocket plane'
  },
  stayOf = id => Object.keys(HOLDS).find(k => ids(HOLDS[k]).includes(id)) || 'stand';
/* 歌里在说什么，就请谁来当主角。[词, 谁] */
const LEADS = [
  ['时间 时光 岁月 永远 从前 过去 曾经 后来 回忆 记得 等 等待 倒回去 昨天 那年 那天 time yesterday memory memories remember wait waiting forever years ago', 'pocketwatch hourglass camera key feather'],
  ['爱 爱情 爱你 爱过 喜欢 心动 恋爱 相恋 love loving lover baby kiss darling', 'rose ring butterfly key strawberry'],
  ['分手 离开 再见 放手 失去 眼泪 哭 心碎 难过 错过 沉默 goodbye tears cry broken lost leave hurt pain', 'umbrella lock moth ring telephone feather'],
  ['孤单 孤独 寂寞 一个人 夜 深夜 黑夜 失眠 影子 灯光 灯 night lonely alone dark midnight shadow light lights', 'bulb lantern moth cat headphones'],
  ['走 路 远方 旅行 流浪 出发 脚步 方向 回家 road way walk home far away journey', 'suitcase hat bike compass bird'],
  ['飞 自由 翅膀 天空 风 高 fly free sky wings wind high', 'bird hotairballoon feather butterfly balloon'],
  ['梦 梦想 星星 星空 宇宙 月亮 dream dreams star stars moon heaven', 'star moon hotairballoon rocket jellyfish'],
  ['说 话 电话 听 声音 名字 告诉 call phone say said tell talk words listen', 'telephone headphones bird'],
  ['跳舞 派对 音乐 节奏 今晚 摇摆 dance dancing party music beat floor tonight', 'sunglasses tophat headphones cherry'],
  ['看 眼睛 模样 样子 美 漂亮 酷 look looking eyes see pretty beautiful cool', 'sunglasses butterfly camera crown'],
  ['钱 王 第一 赢 疯狂 规则 兄弟 战斗 money king queen crown win boss crazy fight', 'crown sunglasses skull crow boxingglove'],
  ['妈妈 爸爸 外婆 小时候 童年 家 陪 朋友 mama mother father home friend friends young', 'teddy bird dog umbrella balloon'],
  ['雨 下雨 大雨 rain raining', 'umbrella duck'],
  ['雪 冬天 冷 snow winter cold', 'lantern hat penguin'],
  ['秘密 心里 心事 真相 secret secrets inside mind truth', 'key lock mask moth']
].map(([w, p]) => [w.split(' '), p.split(' ')]);
const leadsIn = groupsIn(LEADS.map(l => l[0]));
/* 能当主角的有哪些。自己的照片也行 */
const canLead = id => hasCut(id) && (stayOf(id) !== 'stand' || LEADS.some(l => l[1].includes(id)) || STYLES.some(s => ids(s.star).includes(id)));
/* 主角用哪一张照片，从头到尾都是这一张。没写的从拍到全身的里面挑 */
const LEAD_N = { hat: [0], tophat: [0, 2], headphones: [0, 1, 2], lantern: [0], rose: [0, 2], feather: [0, 2], butterfly: [0, 3], moth: [0, 1], bird: [1, 3], crow: [0], swallow: [0], camera: [0], skull: [1], umbrella: [0], cat: [1], key: [0], globe: [0] },
  leadN = (id, sd) => {
    if (!hasCut(id)) return 0;
    const A = LEAD_N[id] || CUTOUTS[id].map((_, i) => i).filter(i => poseOf({ id, n: i }) !== 1);
    return A[sd % A.length] ?? 0;
  };
/* 定班底：{ hero: { id, n, hold } 或者空, props: [七样东西] }。hit 是每句唱到了什么 [[编号, …], …] */
function planCast(hits, seed) {
  const V = {},
    K = styleNow(),
    add = (M, id, v) => hasCut(id) && (M[id] = (M[id] || 0) + v),
    luck = id => 0.45 + 0.9 * rnd(seed * 3 + hashOf(id)),
    T = S.lines.map(x => x.text + ' ' + (x.tr || ''));
  let hero = null;
  if (S.hero !== 'none') {
    const own = pickOf(S.hero) || (MEDIA[S.hero] && { id: S.hero, n: 0 });
    if (own) hero = { id: own.id, n: own.n, hold: stayOf(own.id) };
    else {
      for (const q of thingsIn(S.ttl || '', '', toks(S.ttl || ''))) if (canLead(q.id)) add(V, q.id, 9);
      for (const A of hits) for (const id of A) if (canLead(id)) add(V, id, 1.3);
      for (const l of T) for (const i of new Set(leadsIn(l).flatMap(([, G]) => G))) for (const id of LEADS[i][1]) add(V, id, 0.5);
      for (const id of ids(K.star)) add(V, id, 1);
      const id = Object.keys(V).sort((a, b) => V[b] * luck(b) - V[a] * luck(a))[0];
      if (id) hero = { id, n: leadN(id, seed), hold: stayOf(id) };
    }
  }
  /* 道具：唱到的先算，再看整首歌的心情常想到什么，最后从这种风格带的东西里补。站得住、认得清的才要 */
  const P = {};
  for (const A of hits) for (const id of A) add(P, id, 0.9);
  for (const l of T) {
    const A = feelIn(l);
    for (const id of A) add(P, id, 1.2 / Math.max(3, A.length));
  }
  ids(K.props).forEach(id => add(P, id, 0.55));
  const props = Object.keys(P)
    .filter(id => id !== hero?.id && wholeOf(id, 0) >= 0)
    .sort((a, b) => P[b] * luck(b) - P[a] * luck(a))
    .slice(0, 7);
  return { hero, props };
}
/* 照片上脸在哪儿：[两眼正中 x, y, 戴上眼镜有多宽, 头顶 x, y]，都按照片的宽高算，左上角是 0。没写的从照片的轮廓上找头顶 */
const HEADS = {
  cat0: [0.5, 0.52, 0.66, 0.5, 0.15],
  cat1: [0.28, 0.25, 0.4, 0.3, 0.07],
  cat2: [0.18, 0.66, 0.32, 0.2, 0.6],
  cat3: [0.12, 0.32, 0.22, 0.13, 0.08],
  dog0: [0.88, 0.14, 0.2, 0.86, 0.03],
  dog1: [0.2, 0.4, 0.28, 0.24, 0.27],
  dog2: [0.22, 0.33, 0.34, 0.32, 0.02],
  dog3: [0.47, 0.72, 0.46, 0.47, 0.55],
  lion0: [0.84, 0.32, 0.34, 0.78, 0.04],
  lion1: [0.33, 0.36, 0.22, 0.37, 0.05],
  lion2: [0.42, 0.27, 0.48, 0.42, 0.07],
  lion3: [0.44, 0.34, 0.5, 0.46, 0.08],
  tiger0: [0.42, 0.17, 0.72, 0.46, 0.02],
  tiger1: [0.13, 0.3, 0.24, 0.16, 0.05],
  wolf0: [0.1, 0.26, 0.2, 0.11, 0.1],
  wolf1: [0.72, 0.17, 0.46, 0.72, 0.07],
  fox0: [0.9, 0.28, 0.2, 0.9, 0.12],
  fox1: [0.88, 0.28, 0.22, 0.88, 0.12],
  fox2: [0.36, 0.22, 0.6, 0.38, 0.1],
  bear0: [0.84, 0.18, 0.24, 0.74, 0.05],
  bear1: [0.2, 0.21, 0.32, 0.24, 0.07],
  bear2: [0.9, 0.22, 0.2, 0.9, 0.08],
  koala0: [0.2, 0.22, 0.3, 0.28, 0.07],
  owl0: [0.12, 0.17, 0.26, 0.16, 0.02],
  rabbit0: [0.16, 0.32, 0.22, 0.24, 0.24],
  rabbit1: [0.16, 0.36, 0.24, 0.22, 0.28],
  horse0: [0.14, 0.18, 0.26, 0.18, 0.04],
  horse1: [0.9, 0.16, 0.16, 0.9, 0.02],
  deer0: [0.9, 0.42, 0.18, 0.92, 0.3],
  elephant2: [0.25, 0.25, 0.3, 0.3, 0.06],
  elephant3: [0.42, 0.28, 0.44, 0.42, 0.05],
  giraffe1: [0.44, 0.3, 0.36, 0.52, 0.13],
  zebra0: [0.1, 0.2, 0.18, 0.13, 0.03],
  penguin0: [0.42, 0.13, 0.5, 0.48, 0.02],
  duck0: [0.72, 0.18, 0.2, 0.7, 0.01],
  duck1: [0.17, 0.13, 0.22, 0.2, 0.01],
  statue0: [0.5, 0.28, 0.6, 0.52, 0.02],
  statue1: [0.72, 0.4, 0.5, 0.6, 0.02],
  statue2: [0.48, 0.14, 0.42, 0.49, 0.01],
  mask0: [0.5, 0.38, 0.66, 0.5, 0.14],
  teddy0: [0.25, 0.15, 0.3, 0.25, 0.05],
  robot0: [0.5, 0.22, 0.42, 0.5, 0.14],
  robot1: [0.38, 0.22, 0.72, 0.55, 0.06],
  angel1: [0.5, 0.2, 0.17, 0.5, 0.06],
  snowman0: [0.5, 0.08, 0.5, 0.5, 0.01],
  snowman1: [0.6, 0.16, 0.28, 0.6, 0.02],
  pumpkin1: [0.49, 0.56, 0.7, 0.5, 0.13],
  bird1: [0.17, 0.11, 0.2, 0.26, 0.01],
  bird3: [0.82, 0.06, 0.18, 0.8, 0.01],
  house0: [0.42, 0.42, 0.62, 0.66, 0.12],
  house1: [0.5, 0.36, 0.6, 0.44, 0.05],
  sofa1: [0.5, 0.42, 0.6, 0.5, 0.02]
};
const crowns = new Map();
function skullOf(p) {
  const k = p.id + (hasCut(p.id) ? p.n % CUTOUTS[p.id].length : ''),
    had = HEADS[k] || crowns.get(k);
  if (had) return had;
  /* 圆的、没有脸的，眼镜戴在偏上的地方 */
  const face_ = [0.5, 0.4, 0.66, 0.5, 0.02],
    img = hasCut(p.id) ? CUT[p.id]?.[p.n % CUTOUTS[p.id].length] : MEDIA[p.id] && pic(MEDIA[p.id]);
  if (!img) return face_;
  const N = 40,
    [, q] = sheetOf(N, N);
  q.drawImage(img, 0, 0, N, N);
  const d = q.getImageData(0, 0, N, N).data;
  /* 从上往下找第一排够宽的：细细的天线、把手不算 */
  for (let y = 0; y < N; y++) {
    const A = Array.from({ length: N }, (_, x) => x).filter(x => d[(y * N + x) * 4 + 3] > 200);
    if (A.length < N * 0.1) continue;
    face_[3] = (A[Math.floor(A.length / 2)] + 0.5) / N;
    face_[4] = y / N;
    break;
  }
  crowns.set(k, face_);
  return face_;
}
/* 能写字的地方：[正中在哪儿 x, y, 最多占它多宽]，按照片的宽高算，正中是 0。一样东西几张照片写的地方不同，编号后面带上是第几张 */
const FACES = {
  moon: [0, 0, 0.72],
  sun: [0, 0, 0.72],
  globe: [0, 0, 0.72],
  globe1: [0, -0.2, 0.7],
  globe2: [0, 0.18, 0.72],
  globe3: [-0.04, -0.3, 0.5],
  book: [0, 0, 0.74],
  drum: [0, 0.06, 0.74],
  cloud: [0, 0.14, 0.72],
  pumpkin: [0, 0.08, 0.74],
  hotairballoon: [0, -0.2, 0.7],
  suitcase: [0, 0.08, 0.78],
  umbrella: [0, 0, 0.62],
  cake: [0, 0.3, 0.62],
  tv0: [-0.17, 0.0, 0.3],
  tv1: [-0.16, -0.12, 0.38],
  tv2: [0, -0.14, 0.42],
  record: [0, 0, 0.62],
  plate: [0, 0, 0.58],
  mirror0: [-0.25, 0, 0.42],
  mirror1: [-0.06, -0.22, 0.72],
  frame: [0.01, 0.02, 0.44],
  envelope: [0, 0.05, 0.78],
  card: [0, 0.02, 0.74],
  window0: [0, 0, 0.7],
  door2: [0.02, 0.04, 0.72],
  bottle0: [0, 0.29, 0.66],
  bottle2: [0, 0.08, 0.72],
  sofa1: [0, 0, 0.7],
  sofa2: [0, 0.05, 0.72],
  ship0: [0, 0.22, 0.66],
  sailboat2: [-0.05, 0, 0.44],
  teacup: [-0.12, 0.05, 0.56],
  compass1: [0, 0, 0.56],
  lock0: [0, 0.2, 0.78],
  lock1: [-0.02, 0.22, 0.74],
  bell: [0, 0.14, 0.6],
  star: [0, 0.06, 0.44],
  clock0: [0, 0.03, 0.5],
  pocketwatch: [0, 0.15, 0.68],
  tophat: [0, 0, 0.5],
  strawberry: [-0.1, 0.1, 0.5],
  boxingglove: [0, 0.1, 0.72],
  house: [0, 0.02, 0.6],
  taxi1: [-0.08, 0.1, 0.46],
  phonebooth1: [0, 0.1, 0.66],
  icecream: [0, -0.16, 0.66],
  heels: null
};
const numbered = (M, p) => (hasCut(p.id) ? (M[p.id + (p.n % CUTOUTS[p.id].length)] ?? M[p.id] ?? null) : null),
  faceOf = p => numbered(FACES, p);
/* 有洞、有镜面的，镜头能从这里钻进去：[正中 x, y, 半宽, 半高, 什么形状]，按照片的宽高算，正中是 0 */
const OPENS = {
  pocketwatch: [0, 0.155, 0.43, 0.31, 'round'],
  clock0: [0, 0.03, 0.33, 0.21, 'round'],
  clock1: [0, 0.08, 0.24, 0.15, 'round'],
  mirror0: [-0.25, 0, 0.2, 0.38, 'round'],
  mirror1: [-0.05, -0.22, 0.42, 0.26, 'round'],
  frame: [0.01, 0.02, 0.27, 0.27, 'round'],
  window0: [0, 0, 0.36, 0.36, 'rect'],
  window1: [0, -0.14, 0.38, 0.28, 'rect'],
  door0: [0.02, 0.13, 0.4, 0.3, 'round'],
  door1: [0.02, 0.12, 0.36, 0.22, 'round'],
  door2: [0, 0.02, 0.38, 0.44, 'arch'],
  tv0: [-0.17, 0.0, 0.17, 0.2, 'rect'],
  tv1: [-0.16, -0.12, 0.21, 0.26, 'rect'],
  tv2: [0, -0.14, 0.22, 0.17, 'rect'],
  camera0: [0.28, 0.2, 0.16, 0.13, 'round'],
  camera1: [0.1, 0.17, 0.07, 0.1, 'round'],
  moon: [0, 0, 0.46, 0.46, 'round'],
  sun: [0, 0, 0.46, 0.46, 'round'],
  globe0: [0, 0, 0.46, 0.46, 'round'],
  record: [0, 0, 0.46, 0.46, 'round'],
  plate: [0, 0, 0.31, 0.31, 'round'],
  tent: [0, 0.06, 0.13, 0.27, 'arch'],
  eye0: [0.03, 0.08, 0.16, 0.26, 'round'],
  eye1: [0.1, 0.14, 0.23, 0.34, 'round'],
  ring0: [0, 0.12, 0.38, 0.36, 'round'],
  compass0: [0.04, 0.13, 0.36, 0.25, 'round'],
  compass1: [0, 0, 0.36, 0.36, 'round'],
  cage0: [0, -0.1, 0.4, 0.26, 'rect'],
  radio0: [0, -0.15, 0.3, 0.26, 'arch'],
  house0: [0.0, 0.0, 0.1, 0.12, 'rect'],
  coffee: [0, -0.3, 0.3, 0.16, 'round'],
  star0: [0, 0.02, 0.4, 0.4, 'star'],
  sunglasses: [-0.25, 0, 0.19, 0.38, 'round']
};
