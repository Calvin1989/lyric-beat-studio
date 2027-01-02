/* 把整首歌排成一幅画，这里只排，不画。按风格有两种排法：
   长卷（road）从左往右一站一站，几句连着的歌词在同一个地方唱（一幕），镜头跟着歌声一路走过去；
   大画（mural）一句占一格，绕着中间的歌名一圈圈排开，镜头在上面凑近、拉远，再唱到同一句就回到老地方。
   唱到什么，那样东西就添进画里，留在那儿。同样的歌词每次排出来都一样 */
/* 字怎么放。at(p) 给出这一站的版面：B 每一块字，H 照片的位置（第一张是主角）。
   x 是离这一站正中多远（画面宽的几成），y 从上往下（画面高的几成），w h 是最多占多大。
   p：wide 横屏，s 主角在哪一边（1 右 -1 左），gy 脚踩在哪，air 主角是飘着的 */
const FORMS = {
  side: {
    n: '字在照片旁边',
    at: p =>
      p.wide
        ? {
            B: [{ x: -p.s * 0.215, y: 0.41, w: 0.46, h: 0.62 }],
            H: [
              { x: p.s * 0.245, y: p.air ? 0.46 : p.gy, w: 0.46, h: p.air ? 0.6 : 0.76 },
              { x: -p.s * 0.34, y: p.gy + 0.05, w: 0.18, h: 0.24 },
              { x: -p.s * 0.1, y: p.gy + 0.06, w: 0.17, h: 0.22 }
            ]
          }
        : FORMS.top.at(p)
  },
  top: {
    n: '字在照片上面',
    at: p =>
      p.wide
        ? {
            B: [{ x: 0, y: 0.25, w: 0.9, h: 0.37 }],
            H: [
              { x: p.s * 0.05, y: p.air ? 0.69 : p.gy, w: 0.46, h: p.air ? 0.44 : 0.52 },
              { x: -p.s * 0.31, y: p.gy, w: 0.24, h: 0.36 },
              { x: p.s * 0.36, y: p.gy + 0.03, w: 0.22, h: 0.32 }
            ]
          }
        : {
            B: [{ x: 0, y: 0.235, w: 0.88, h: 0.27 }],
            H: [
              { x: p.s * 0.04, y: p.air ? 0.6 : p.gy, w: 0.86, h: p.air ? 0.34 : 0.42 },
              { x: -p.s * 0.3, y: p.gy + 0.07, w: 0.38, h: 0.19 },
              { x: p.s * 0.33, y: p.gy + 0.09, w: 0.34, h: 0.17 }
            ]
          }
  },
  stand: {
    n: '字立在地上',
    at: p =>
      p.wide
        ? {
            B: [{ x: 0, y: 0.755, w: 0.86, h: 0.36, how: 'stand' }],
            H: [
              { x: p.s * 0.2, y: p.air ? 0.3 : p.gy - 0.2, w: 0.38, h: p.air ? 0.44 : 0.58 },
              { x: -p.s * 0.24, y: p.air ? 0.28 : p.gy - 0.2, w: 0.28, h: 0.34 },
              { x: -p.s * 0.02, y: p.gy - 0.22, w: 0.18, h: 0.24 }
            ]
          }
        : {
            B: [{ x: 0, y: 0.7, w: 0.9, h: 0.26, how: 'stand' }],
            H: [
              { x: p.s * 0.1, y: p.air ? 0.33 : p.gy - 0.17, w: 0.76, h: p.air ? 0.3 : 0.38 },
              { x: -p.s * 0.28, y: p.air ? 0.2 : p.gy - 0.16, w: 0.36, h: 0.18 },
              { x: p.s * 0.34, y: p.gy - 0.18, w: 0.3, h: 0.16 }
            ]
          }
  },
  big: {
    n: '一个大词',
    at: p =>
      p.wide
        ? {
            B: [
              { part: 'key', x: 0, y: 0.4, w: 0.92, h: 0.46, max: 0.46 },
              { part: 'before', x: -p.s * 0.06, y: 0.1, w: 0.78, h: 0.12 },
              { part: 'after', x: -p.s * 0.2, y: 0.8, w: 0.5, h: 0.24, how: 'plate' }
            ],
            H: [
              { x: p.s * 0.27, y: p.air ? 0.72 : p.gy + 0.05, w: 0.36, h: 0.5 },
              { x: -p.s * 0.36, y: p.gy + 0.05, w: 0.2, h: 0.3 },
              { x: 0, y: p.gy + 0.06, w: 0.16, h: 0.22 }
            ]
          }
        : {
            B: [
              { part: 'key', x: 0, y: 0.27, w: 0.94, h: 0.22, max: 0.38 },
              { part: 'before', x: 0, y: 0.115, w: 0.8, h: 0.08 },
              { part: 'after', x: 0, y: 0.43, w: 0.8, h: 0.1, how: 'plate' }
            ],
            H: [
              { x: p.s * 0.06, y: p.air ? 0.66 : p.gy + 0.03, w: 0.8, h: 0.36 },
              { x: -p.s * 0.33, y: p.gy + 0.07, w: 0.32, h: 0.17 },
              { x: p.s * 0.36, y: p.gy + 0.08, w: 0.28, h: 0.15 }
            ]
          }
  },
  plate: {
    n: '写在牌子上',
    at: p => {
      const q = FORMS[p.wide ? 'side' : 'top'].at(p);
      return { ...q, B: [{ ...q.B[0], w: p.wide ? 0.5 : 0.86, how: 'plate' }] };
    }
  },
  note: {
    n: '写在一张纸上',
    at: p =>
      p.wide
        ? {
            B: [{ x: -p.s * 0.2, y: 0.49, w: 0.4, h: 0.5, how: 'ink', sheet: { w: 0.47, h: 0.72, r: -p.s * 0.035 } }],
            H: [
              { x: p.s * 0.25, y: p.air ? 0.48 : p.gy + 0.02, w: 0.42, h: p.air ? 0.56 : 0.7 },
              { x: -p.s * 0.41, y: p.gy + 0.07, w: 0.18, h: 0.28 },
              { x: p.s * 0.03, y: p.gy + 0.08, w: 0.16, h: 0.24 }
            ]
          }
        : {
            B: [{ x: 0, y: 0.3, w: 0.74, h: 0.26, how: 'ink', sheet: { w: 0.86, h: 0.38, r: -p.s * 0.03 } }],
            H: [
              { x: p.s * 0.12, y: p.air ? 0.67 : p.gy + 0.04, w: 0.76, h: 0.34 },
              { x: -p.s * 0.33, y: p.gy + 0.07, w: 0.32, h: 0.18 },
              { x: p.s * 0.37, y: p.gy + 0.09, w: 0.26, h: 0.15 }
            ]
          }
  },
  band: {
    n: '写在缎带上',
    at: p =>
      p.wide
        ? {
            B: [{ x: 0, y: 0.845, w: 0.72, h: 0.13, how: 'ink', band: 1 }],
            H: [
              { x: 0, y: p.air ? 0.42 : 0.83, w: 0.5, h: p.air ? 0.6 : 0.7 },
              { x: -0.31, y: 0.82, w: 0.26, h: 0.42 },
              { x: 0.31, y: 0.82, w: 0.26, h: 0.42 }
            ]
          }
        : {
            B: [{ x: 0, y: 0.72, w: 0.74, h: 0.075, how: 'ink', band: 1 }],
            H: [
              { x: 0, y: p.air ? 0.4 : 0.71, w: 0.88, h: p.air ? 0.36 : 0.46 },
              { x: -0.3, y: 0.7, w: 0.4, h: 0.24 },
              { x: 0.3, y: 0.7, w: 0.4, h: 0.24 }
            ]
          }
  }
};
/* 写在卡片、信封上的，和写在纸上的摆法差不多 */
for (const [id, n, w, h] of [
  ['card', '写在纸牌上', [0.35, 0.86], [0.66, 0.42]],
  ['letter', '写在信封上', [0.52, 0.58], [0.9, 0.27]]
])
  FORMS[id] = {
    n,
    at: p => {
      const q = FORMS.note.at(p),
        [W, H] = p.wide ? w : h,
        b = q.B[0];
      return { ...q, B: [{ ...b, w: W * 0.8, h: H * 0.56, sheet: { w: W, h: H, r: b.sheet.r, kind: id } }] };
    }
  };
FORMS.arc = {
  n: '绕着照片写',
  at: p => ({
    B: [{ x: 0, y: p.wide ? 0.33 : 0.43, w: p.wide ? 0.37 : 0.44, h: 0.2, how: 'arc' }],
    H: [
      { x: 0, y: p.wide ? 0.38 : 0.43, w: p.wide ? 0.4 : 0.66, h: p.wide ? 0.6 : 0.36, mid: 1 },
      { x: -p.s * 0.36, y: p.gy, w: p.wide ? 0.2 : 0.3, h: p.wide ? 0.32 : 0.16 },
      { x: p.s * 0.37, y: p.gy, w: p.wide ? 0.18 : 0.28, h: p.wide ? 0.28 : 0.15 }
    ]
  })
};
FORMS.balloons = {
  n: '写在气球上',
  at: p => {
    const q = FORMS.top.at(p);
    return { ...q, B: [{ ...q.B[0], y: p.wide ? 0.29 : 0.25, h: p.wide ? 0.46 : 0.36, how: 'balloons' }] };
  }
};
/* 字在固定位置的那几种放法用：照片站在正中，不和字抢 */
const SOLO = p =>
  p.wide
    ? {
        B: [],
        H: [
          { x: p.s * 0.16, y: p.air ? 0.4 : p.gy - 0.08, w: 0.42, h: p.air ? 0.52 : 0.62 },
          { x: -p.s * 0.22, y: p.gy - 0.06, w: 0.26, h: 0.4 },
          { x: -p.s * 0.02, y: p.gy - 0.1, w: 0.18, h: 0.26 }
        ]
      }
    : {
        B: [],
        H: [
          { x: p.s * 0.06, y: p.air ? 0.4 : p.gy - 0.1, w: 0.84, h: 0.4 },
          { x: -p.s * 0.3, y: p.gy - 0.06, w: 0.38, h: 0.2 },
          { x: p.s * 0.33, y: p.gy - 0.08, w: 0.32, h: 0.17 }
        ]
      };
/* 从第 n 张起，下一张拍到全身的是第几张；一张都没有就是 -1 */
const wholeOf = (id, n) => {
  const N = CUTOUTS[id].length;
  for (let i = 0; i < N; i++) if (poseOf({ id, n: n + i }) !== 1) return n + i;
  return -1;
};
/* 鸟里张着翅膀的是第几张，贴在天上时用它，别让站着的鸟飘在半空 */
const WING = { eagle: 0, crow: 2, swallow: 0, pigeon: 1, parrot: 1, crane: 0 },
  flyOf = (id, n) => WING[id] ?? Math.max(0, wholeOf(id, n));
/* 平时就在天上、水里飘着的，别的都踩在地上 */
const FLOATS = new Set(
  'moon sun star cloud balloon hotairballoon butterfly bee dragonfly ladybug moth eagle gull swallow hummingbird plane rocket feather lantern bulb jellyfish fish koi dolphin whale headphones umbrella eye lips mask sunglasses globe'.split(' ')
);
const floats = id => FLOATS.has(id),
  SKYLY = new Set(['moon', 'sun', 'star', 'cloud']);
/* 排好的画。kind 哪种排法，st 镜头停的每一站，sc 每一幕，land 地面上的每一处，dec 大画上散着的花草，spare 大画末尾空着的几格；
   hero 贯穿整首歌的主角，props 反复出现的几样道具，flora 用哪几种花草（cast.js） */
let world = { kind: 'road', st: [], sc: [], land: [], dec: [], spare: [], cast: [], hero: null, props: [], flora: [], no: 0 };
/* 用自己的照片、视频当背景时，周围不添东西 */
const OWN_PLACE = { n: '自己的照片', near: '', mid: '', air: '' },
  WALL_PLACE = { n: '大画', near: '', mid: '', air: '', wall: 1 },
  placeInfo = pl => PLACES[pl] || (MEDIA[pl] ? OWN_PLACE : WALL_PLACE);
const hashOf = s => [...s].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 99991, 7),
  unitsOf = s => s.replace(/\s/g, '').length * (isC(s) ? 2 : 1);
/* 一句话里说到了哪些地方：{ 地方: 分数 } */
function placesIn(l) {
  const V = {},
    add = (id, v) => (V[id] = (V[id] || 0) + v);
  for (const w of toks(l)) {
    const b = bare(w.w);
    if (b) for (const [id, p] of PLACE_LIST) if (p.en.has(b)) add(id, SOFT.has(b) ? 1 : 3);
  }
  for (const h of zhFind(l, PLACE_BOOK)) add(PLACE_LIST[h.k][0], SOFT.has(h.w) ? 1 : 3);
  return V;
}
/* 一句歌词和每个地方有多合。原文没说，再看译文 */
function likes(x) {
  const V = placesIn(x.text);
  if (x.tr && !isC(x.text)) for (const [id, v] of Object.entries(placesIn(x.tr))) V[id] = (V[id] || 0) + v / 2;
  return V;
}
/* 这几句在哪儿唱。used 是前面去过的地方，刚去过的不马上再去 */
function pickPlace(T, used, seed) {
  const V = {},
    K = styleNow(),
    home = K.places ? K.places.split(' ') : ['clouds', 'street', 'field'];
  for (const x of T) for (const [id, v] of Object.entries(likes(x))) V[id] = (V[id] || 0) + v;
  /* 先在这种风格常去的地方里挑；明明白白唱到别处的，也去 */
  home.forEach((id, i) => (V[id] = (V[id] || 0) + 1.8 + 0.5 * rnd(seed + i * 7) - i * 0.03));
  let best = '',
    top = -1e9;
  for (const id in V) {
    const back = used.lastIndexOf(id),
      v = V[id] - (back < 0 ? 0 : 1.6 / (used.length - back));
    if (v > top) {
      top = v;
      best = id;
    }
  }
  return best;
}
/* 唱到了什么天色。没说就是空的。月亮、星星、梦常常只是比方，只提到一回不算天黑，月亮挂在白天也好看 */
const hourWords = groupsIn(Object.values(HOURS).map(h => (h.en + ' ' + h.w).split(' '))),
  likening = /^(月|星|流星|银河|梦|做梦|moon|star|dream|dark)/,
  hourOf = T => {
    const V = {};
    for (const x of T) for (const [w, A] of hourWords(x.text)) for (const i of A) V[i] = (V[i] || 0) + (likening.test(w) ? 0.5 : 1);
    const i = Object.keys(V).sort((a, b) => V[b] - V[a])[0];
    return V[i] >= 1 ? Object.keys(HOURS)[i] : '';
  };
/* 一段歌词分成几幕。一幕两三句，最多四句；唱到了别的地方，或者人另外指定了地方，就换一幕 */
function actsOf(A) {
  const R = [];
  let sum = {};
  A.forEach((x, i) => {
    const Ln = S.lines[x.i],
      V = likes(Ln),
      L = lastOf(R),
      here = Object.keys(sum).sort((a, b) => sum[b] - sum[a])[0],
      there = Object.keys(V).sort((a, b) => V[b] - V[a])[0],
      left = A.length - i,
      was = L && S.lines[lastOf(L).i].at;
    if (!L || (Ln.at || '') !== (was || '') || L.length > 3 || (L.length === 3 && left > 1) || (there && V[there] - (V[here] || 0) > 1 && (L.length === 2 || sum[here] > 1))) {
      R.push([x]);
      sum = V;
    } else {
      L.push(x);
      for (const id in V) sum[id] = (sum[id] || 0) + V[id];
    }
  });
  return R;
}
/* 一句里最该放大的那个词：唱到的东西优先，不然挑最长的。返回 [从第几个起, 几个] */
function keyWord(W, hits) {
  let best = [0, 0],
    top = 1;
  for (let i = 0; i < W.length; i++) {
    let n = 1;
    while (W[i + n] && W[i + n].gl) n++;
    const v = W.slice(i, i + n).reduce((a, w) => a + w.w.length, 0) + (hits.some(h => h >= i && h < i + n) ? 5 : 0);
    if (v >= top && n < W.length) {
      top = v;
      best = [i, n];
    }
    i += n - 1;
  }
  /* 后面只剩“了”“的”这样一个字，别让它孤零零的 */
  const rest = W.slice(best[0] + best[1]);
  if (rest.length && best[1] && rest.reduce((a, w) => a + unitsOf(w.w), 0) <= 2) best[1] += rest.length;
  return best;
}
/* 定好每一幕在哪儿。同样的几句再唱一遍，还回同一个地方（S.vary 开着就当成新的）；和上一幕同一个地方的，就接着往下走，不换 */
function planPlaces(acts, seed0) {
  const places = new Map(),
    used = [],
    own_ = myLook().hour;
  let hour = own_;
  for (const L of acts) {
    const T = L.map(x => S.lines[x.i]),
      key = T.map(x => keyOf(x.text)).join('|') + (S.vary ? '|' + used.length : ''),
      seed = hashOf(key) + seed0,
      own = T.map(x => x.at).find(id => PLACES[id] || MEDIA[id]);
    let q = own ? { pl: own } : places.get(key);
    if (!q) places.set(key, (q = { pl: pickPlace(T, used, seed), hour: hourOf(T) }));
    used.push(q.pl);
    /* 没再提天色，就慢慢转回原来的：天黑了先天亮，再到白天 */
    hour = q.hour || (own && hourOf(T)) || (hour === 'night' && own_ !== 'night' ? 'dawn' : own_);
    /* 晚上拍的城、月球，天也得是黑的 */
    const at = PLACES[q.pl]?.lit || PLACES[q.pl]?.dark ? 'night' : hour;
    let c = lastOf(world.sc);
    if (!c || c.pl !== q.pl) world.sc.push((c = { pl: q.pl, hour: at, seed, t: L[0].t, pal: Math.floor(rnd(seed + 5) * 3) }));
    L.sc = c;
  }
}
/* 一句里请哪几样东西来，字怎么放。last 是上一句的放法，met 是刚来过的，尽量不连着用；nth 是同一句第几次唱，次次换样子时才不是 0；
   idle.n 数着没唱到具体东西的是第几句 */
function planLine(x, c, seed0, take, last, mine, met, nth, idle) {
  const Ln = S.lines[x.i],
    P = placeInfo(c.pl),
    K = styleNow(),
    seed = hashOf(keyOf(Ln.text) + c.pl) + seed0 + nth * 131,
    no = Ln.icon === 'none',
    hit = no ? [] : thingsIn(Ln.text, Ln.tr, x.W, seed).slice(0, 3),
    pics = hit.map(h => take(h.id, h.wi)),
    /* 只拍到半身的，当得了主角，当不了陪衬 */
    fit_ = id => (!pics.length || wholeOf(id, 0) >= 0) && !met.slice(-4).includes(id) && id !== world.hero?.id && !pics.some(p => p.id === id),
    any = (A, k) => A[Math.floor(rnd(seed + k) * A.length)],
    /* 没唱到具体东西的句子：隔几句由主角自己站中间，别的从这首歌的几样道具里挑，先挑合这一句心情的。
       陪衬的看地方，教室里不冒出海豚；墙上什么都能贴，还是从道具里挑。没有合适的就不请 */
    here = P.wall ? [] : ids(P.mid),
    guest = k => {
      const hero = world.hero;
      if (k === 1 && hero && idle.n++ % (['wear', 'hat', 'land'].includes(hero.hold) ? 5 : 3) === 0 && !met.slice(-3).includes(hero.id)) return pics.push(take(hero.id));
      const feel = k === 1 ? feelIn(Ln.text + ' ' + (Ln.tr || '')).filter(id => world.props.includes(id)) : [],
        A = [feel.filter(fit_), k > 1 ? here.filter(fit_) : [], k > 1 && here.length ? [] : world.props.filter(fit_), k === 1 ? world.props : []].find(q => q.length);
      if (A) pics.push(take(any(A, k)));
    };
  if (Ln.icon && !no) pics[0] = { ...(pickOf(Ln.icon) || { id: Ln.icon, n: 0 }), wi: pics[0]?.wi ?? -1 };
  const real = pics.length > 0 || (!no && mine.length > 0);
  if (!no) {
    if (!pics.length && mine.length) pics.push(mine[mine.turn++ % mine.length]);
    if (!pics.length) guest(1);
    if (pics.length === 1 && rnd(seed + 2) < 0.4) guest(3);
    if (pics.length === 2 && world.kind === 'mural' && rnd(seed + 4) < 0.35) guest(5);
  }
  /* slot 原来是第几样。人把后面几样换成别的、去掉了，照人的来 */
  pics.splice(
    0,
    9,
    ...pics
      .map((p, slot) => {
        const v = slot && Ln.also?.[slot];
        return { ...p, ...(v && (pickOf(v) || { id: v, n: 0 })), wi: p.wi, slot };
      })
      /* 主角本来就在场，不再多贴一个 */
      .filter((p, i) => p.id !== 'none' && !(i && p.id === world.hero?.id))
  );
  const hits = hit.filter(h => !h.tr).flatMap(h => Array.from({ length: h.n }, (_, i) => h.wi + i)),
    n = unitsOf(Ln.text),
    key = keyWord(x.W, hits),
    kl = x.W.slice(key[0], key[0] + key[1]).reduce((a, w) => a + unitsOf(w.w), 0),
    some = pics.length > 0,
    half = some && flatCut(pics[0]),
    land = !P.wall && !P.lie?.match(/up|down/),
    fly = some && (!land || floats(pics[0].id)),
    V = {
      side: some && n > 5 && n < 36 ? 0.9 : 0,
      top: n < 40 ? 0.8 : 0.3,
      stand: land && n <= 26 && !half ? (!some || fly ? 1.2 : 0.7) : 0,
      big: kl >= 3 && kl <= 14 && n - kl <= 18 && n > kl ? 0.95 : 0,
      plate: some && n >= 5 && n <= 34 ? 0.7 : 0,
      note: n > 30 ? 1.5 : 0.35,
      band: some && n >= 4 && n <= 24 ? 0.85 : 0,
      card: n >= 5 && n <= 20 ? 0.5 : 0,
      letter: n >= 6 && n <= 32 ? 0.35 : 0,
      arc: fly && !half && n >= 6 && n <= 22 ? 0.75 : 0,
      balloons: n >= 4 && n <= 26 && x.W.length > 2 ? 0.3 : 0
    };
  let form = Ln.shot,
    top = -1;
  if (!FORMS[form])
    for (const f in V) {
      const v = V[f] * (K.form[f] || 1) * (f === last ? 0.15 : 1) * (0.45 + rnd(seed + f.length * 7 + f.charCodeAt(0) + f.charCodeAt(1)));
      if (v > top) {
        top = v;
        form = f;
      }
    }
  return { form, pics, hits, key, seed, real };
}
function planWorld() {
  const K = styleNow();
  world = { kind: K.plan, st: [], sc: [], land: [], dec: [], spare: [], cast: [], hero: null, props: [], flora: [], no: world.no + 1 };
  if (!show.length) return;
  /* 每句都指定了地方的（比如拿自己的视频当背景），大画也得走着看 */
  if (S.lines.some(x => x.at)) world.kind = 'road';
  const seed0 = S.seed * 17,
    mix = (A, k) => A.map((v, i) => [rnd(seed0 + k + i * 7), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  Object.assign(
    world,
    planCast(
      show.map(x => (S.lines[x.i].icon === 'none' ? [] : thingsIn(S.lines[x.i].text, S.lines[x.i].tr, x.W, hashOf(keyOf(S.lines[x.i].text))).map(h => h.id))),
      S.seed
    ),
    /* 花草一首歌只用三种，走到哪儿都是这几种 */
    { flora: mix(ids(K.flora), 3).slice(0, 3) }
  );
  const acts = secList().flatMap(s => (world.kind === 'mural' ? [s.L] : actsOf(s.L))),
    nth = {},
    /* 同一样东西有好几张照片，轮着用；陪衬的不用只拍到半身的 */
    take = (id, wi = -1) => {
      /* 主角从头到尾都是同一张照片 */
      if (id === world.hero?.id) return { id, n: world.hero.n, wi };
      const n = (nth[id] ?? -1) + 1,
        k = wi < 0 ? wholeOf(id, n) : n;
      return { id, n: (nth[id] = k < 0 ? n : k), wi };
    },
    mine = S.mine.filter(id => MEDIA[id]).map(id => ({ id, n: 0, wi: -1 }));
  mine.turn = 0;
  if (world.kind === 'mural') {
    const c = { pl: 'wall', hour: 'day', seed: seed0 + 1, t: 0, pal: 0 };
    world.sc.push(c);
    for (const L of acts) L.sc = c;
  } else planPlaces(acts, seed0);
  const had = new Map(),
    times = {},
    idle = { n: 0 },
    met = [];
  let last = '';
  /* 先把每一句的内容定好，同样的句子定一次；要次次换样子的，唱一次定一次 */
  for (const L of acts)
    L.forEach(x => {
      const Ln = S.lines[x.i],
        w = keyOf(Ln.text),
        no = S.vary ? (times[w] = (times[w] ?? -1) + 1) : 0,
        k = JSON.stringify([w, no, Ln.icon, Ln.also, Ln.shot, Ln.act, Ln.swap, L.sc.pl]);
      let q = had.get(k);
      if (!q) had.set(k, (q = { k, ...planLine(x, L.sc, seed0, take, last, mine, met, no, idle) }));
      last = q.form;
      met.push(...q.pics.map(p => p.id));
      met.splice(0, met.length - 9);
      x.plan = q;
    });
  (world.kind === 'mural' ? planMural : planRoad)(acts, seed0);
  const { st } = world;
  dealMarks(
    st.filter(s => s.L && !s.first),
    seed0 + 7
  );
  for (const s of st) if (s.first) s.ink = s.first.ink;
  /* 没人唱的时候出来跳的：自己的照片、唱到过的，不够再从这种风格带的东西里补 */
  const sung = st.flatMap(s => (s.pics || []).filter(p => p.wi >= 0).map(p => p.id));
  world.cast = [...new Set([...mine.slice(0, 5).map(p => p.id), ...sung, ...world.props])].filter(id => id !== world.hero?.id).slice(0, 15);
  st.forEach((s, i) => {
    const p = st[i - 1],
      q = st[i + 1];
    s.pics ??= [];
    s.set ??= [];
    s.len = s.L ? s.L.end - s.t : (q ? q.t : dur) - s.t;
    /* 再唱到同一句，上次的字还留在画里的，只有隔着一段没人唱的时候；别的早淡掉了 */
    s.left = !!s.first && p?.kind !== 'line';
    /* 镜头提前多久动身：等上一句的最后一个词唱出来；tail 是开口以后还要走多久才停稳 */
    const [stop, a, b] = S.mode === 'word' ? [0.4, 0.2, 0.75] : [0.12, 0.3, 1.25]; /* 逐词出现的，唱完整句多留一会儿再走 */
    s.lead = !p ? 0 : clamp(s.t - (p.L ? lastOf(p.L.W).t + stop : p.t + 0.6), a, b);
    /* 片尾要退远，走慢一点才不晕 */
    s.tail = s.z < 1 ? clamp(s.len * 0.4, 0.8, 2) : clamp(s.len * 0.2, 0.32, 0.8);
    /* 动身晚了，就边唱边走完，不急着赶 */
    if (S.mode === 'word' && p) s.tail = Math.max(s.tail, Math.min(s.len * 0.4, 1.35 - s.lead));
  });
  dealWipes(seed0);
}
/* 这一句的那一站 */
const stopOf = (x, c, m) => ({
  ...x.plan,
  kind: 'line',
  L: x,
  t: x.t,
  sc: c,
  s: m % 2 ? -1 : 1,
  mark: new Set(x.plan.hits.map(h => x.W[h])),
  /* 唱到的，唱到那个词才添进来；没唱到的早就在画里了。w 是唱到它的时候 */
  pics: x.plan.pics.map(p => {
    const w = x.W[p.wi] ? x.W[p.wi].t : 1e9;
    return { ...p, w, t: w < 1e9 ? w : -99 };
  }),
  fall: fallIn(S.lines[x.i].text, S.lines[x.i].tr, x.W)
});
/* 片尾退远了看画，最多看几秒 */
const BYE = 7;
/* 没人唱的这一阵停几站，一站七秒左右，尾奏慢一点，十秒：唱到过的东西出来跳，镜头不退远。尾奏很长时也先这样，最后几秒才是片尾 */
function restsOf(G) {
  const from = G.kind === 'intro' ? Math.min(5, G.b * 0.55) : G.a + 0.35,
    to = G.kind === 'out' ? G.b - BYE : G.b;
  if ((G.kind === 'intro' && G.b <= 9) || (G.kind === 'out' && to - from < 4)) return [];
  const k = Math.max(1, Math.round((to - from) / (G.kind === 'out' ? 10 : 7)));
  return Array.from({ length: k }, (_, i) => ({ kind: 'rest', t: from + ((to - from) * i) / k, seed: G.n * 31 + i * 7, row: G.n + i }));
}
/* 唱完第 x 句以后的那一阵 */
const restAfter = x => GAPS.filter(q => q.kind !== 'intro' && Math.abs(q.a - x.end) < 0.2).flatMap(restsOf);
/* 片尾从几秒开始。没有尾奏就没有 */
function endAt() {
  const G = lastOf(GAPS);
  return G?.kind !== 'out' ? null : restsOf(G).length ? G.b - BYE : G.a + 0.3;
}
/* 长卷：一站一站往右排 */
function planRoad(acts, seed0) {
  const { st, sc } = world,
    level = c => ({ up: -1, down: 1.02 })[PLACES[c.pl]?.lie] || 0,
    go = s => {
      const p = lastOf(st);
      /* 换了地方多走几步，中间看得到两处接在一起 */
      s.x = p ? p.x + (p.sc === s.sc ? 1 : 1.24) : 0;
      s.y = level(s.sc);
      s.z = 1;
      st.push(s);
    },
    rest = (R, c) => R.forEach(s => go({ ...s, sc: c }));
  for (const L of acts) {
    const c = L.sc,
      G0 = GAPS[0];
    if (!st.length && L[0].t > 1.2) {
      go({ kind: 'title', t: -1, sc: c, seed: seed0 + 3 });
      if (G0?.kind === 'intro') rest(restsOf(G0), c);
    }
    L.forEach((x, m) => {
      go(stopOf(x, c, m));
      rest(restAfter(x), c);
    });
  }
  const bye = endAt(),
    far = lastOf(st).x;
  st.forEach((s, i) => (s.set = dressSet(s, st[i - 1])));
  if (bye != null) st.push({ kind: 'end', t: bye, sc: lastOf(sc), seed: seed0 + 9, x: far, y: lastOf(st).y, z: 1 });
  /* 每一幕从哪里到哪里；xa xb 是它的头一站和末一站 */
  sc.forEach((c, i) => {
    const A = st.filter(s => s.sc === c),
      p = st[st.indexOf(A[0]) - 1];
    c.xa = A[0].x;
    c.xb = lastOf(A).x;
    c.edge = i > 0;
    c.x0 = p ? (p.x + c.xa) / 2 : -9;
  });
  /* 地面上的每一处。去云上时脚下还是原来的地；下水的地方，水面是一片海 */
  for (const c of sc) {
    const lie = PLACES[c.pl]?.lie;
    if (lie === 'up') {
      if (!world.land.length) world.land.push({ ...c, c, pl: 'hills' });
      continue;
    }
    const p = lastOf(world.land),
      before = st[st.findIndex(s => s.sc === c) - 1];
    world.land.push({ ...c, c, pl: lie === 'down' ? 'sea' : c.pl, water: lie === 'down', edge: !!p, x0: before ? (before.x + c.xa) / 2 : -9 });
  }
}
/* 大画上两格隔多远，按一屏宽算 */
const STEP = 1.03;
/* 大画上第 i 格在哪儿：一行往右，下一行往左，像蛇一样走。下一句总在隔壁，拼出来是满满的一整张 */
const cellAt = (i, cols) => {
  const y = Math.floor(i / cols),
    x = i % cols;
  return [y % 2 ? cols - 1 - x : x, y];
};
/* 大画：歌名在头一格，一句一格接着排；格子和格子交界的地方长满花草，镜头拉远看是连着的一整张 */
function planMural(acts, seed0) {
  const { st, sc } = world,
    c = sc[0],
    cells = new Map(),
    G0 = GAPS[0],
    intro = G0?.kind === 'intro' ? restsOf(G0) : [],
    n = new Set(acts.flat().map(x => x.plan.k)).size + 1 + intro.length + acts.flat().flatMap(restAfter).length,
    cols = Math.ceil(Math.sqrt(n)),
    rows_ = Math.ceil(n / cols),
    /* 最后一行没排满的几格，摆上唱到过的东西 */
    spare = Array.from({ length: cols * rows_ - n }, (_, i) => cellAt(n + i, cols));
  /* 没人唱的时候也往隔壁走，不退远：退远了字小得看不清，还露出没唱到的空格 */
  let used = 0;
  const next = () => cellAt(used++, cols),
    go = (s, [x, y]) => st.push(Object.assign(s, { x: x * STEP, y: y * STEP, z: 1 })),
    rest = R => R.forEach(s => go({ ...s, sc: c }, next()));
  go({ kind: 'title', t: -1, sc: c, seed: seed0 + 3, s: 1 }, next());
  rest(intro);
  for (const L of acts)
    L.forEach(x => {
      const s = stopOf(x, c, cells.size),
        q = cells.get(x.plan.k);
      if (q) Object.assign(s, { first: q.s, s: q.s.s, set: q.s.set });
      else cells.set(x.plan.k, { s, at: next() });
      if (!q) s.set = [];
      go(s, cells.get(x.plan.k).at);
      rest(restAfter(x));
    });
  /* 片尾退到看得见最后那几句：三行三列，字还认得出来 */
  const bye = endAt(),
    last = st.findLast(s => s.kind === 'line'),
    near_ = (v, n) => clamp(v, Math.min(1, (n - 1) / 2) * STEP, Math.max(n - 2, (n - 1) / 2) * STEP);
  if (bye != null) st.push({ kind: 'end', t: bye, sc: c, seed: seed0 + 9, x: near_(last.x, cols), y: near_(last.y, rows_), z: Math.max(0.97 / (3 * STEP), Math.min(0.9, 0.97 / (Math.max(cols, rows_) * STEP))) });
  world.spare = spare.map(([x, y], i) => ({ kind: 'rest', x: x * STEP, y: y * STEP, sc: c, pics: [], set: [], seed: seed0 + 60 + i * 7, row: i, t: -9 }));
  /* 唱过的那一格再唱到，垫的还是原来那块 */
  dealBacks(
    [...cells.values()].map(q => q.s),
    seed0
  );
  for (const s of st) if (s.first) s.back = s.first.back;
  /* 格子四角各长一大丛，边上零星几朵，相邻的格子共用，所以镜头走过去是连着的 */
  const K = styleNow(),
    flora = [...world.flora.filter(id => id !== world.hero?.id), ...K.scraps.split(' ')],
    air = ids(K.air).filter(id => id !== world.hero?.id).slice(0, 2),
    seen = new Set(),
    any = (A, v) => A[Math.floor(rnd(v) * A.length)],
    put = (id, sd, o) => id && world.dec.push({ id, n: id[0] === '#' ? 0 : flyOf(id, Math.floor(rnd(sd) * 4)), seed: sd, ...o });
  for (const [a, b] of Array.from({ length: cols * rows_ }, (_, i) => cellAt(i, cols)))
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) {
        const k = a + i / 2 + '|' + (b + j / 2),
          x = (a + i / 2) * STEP,
          y = (b + j / 2) * STEP,
          sd = hashOf(k) + seed0;
        if ((!i && !j) || seen.has(k)) continue;
        seen.add(k);
        if (i && j) {
          const m = 6 + Math.floor(rnd(sd) * 3),
            r0 = rnd(sd + 1) * 6.28;
          for (let n = 0; n < m; n++) put(any(flora, sd + n * 5), sd + n, { x, y, a: r0 + (n / m) * 6.28, d: 0.16 + 0.07 * rnd(sd + n * 3), h: 0.25 + 0.1 * rnd(sd + n * 7) });
          put(any(flora, sd + 91), sd + 40, { x, y, a: r0, d: 0.02, h: 0.34 });
          put(any(air, sd + 7), sd + 50, { x, y, a: rnd(sd + 9) * 6.28, d: 0.3, h: 0.14 });
        } else
          for (let n = 0; n < 2; n++) put(any(rnd(sd + n) < 0.6 ? flora : air, sd + n * 5 + 2), sd + n * 9, { x, y, a: rnd(sd + n * 4) * 6.28, d: 0.05 + n * 0.13, h: 0.13 + 0.06 * rnd(sd + n) });
      }
}
/* 哪几站不是走过去的，是钻进去、拉开、撕开的（wipe.js）。换了地方、到了副歌才用，中间至少隔两句；
   上一句的主角有洞、有镜面，就从那里钻进去 */
function dealWipes(seed0) {
  let rest = 2,
    last = '';
  world.st.forEach((s, i, A) => {
    const p = A[i - 1];
    rest--;
    /* 上一句刚唱完就接着唱的，来不及 */
    if (!p || s.kind === 'end' || p.kind === 'title' || rest > 0 || s.lead < 0.3) return;
    const far = Math.hypot(s.x - p.x, s.y - p.y) > 1.3,
      cho = s.L?.cho && !p.L?.cho,
      hole = p.kind === 'line' && p.pics[0] && numbered(OPENS, p.pics[0]),
      r = rnd(seed0 + i * 11),
      txt = s.L ? S.lines[s.L.i].text : '';
    if (!(far || cho || (p.sc !== s.sc && r < 0.75) || (world.kind === 'mural' && r < 0.3) || (hole && r < 0.6))) return;
    const say = WIPE_WORDS.find(([re]) => re.test(txt))?.[1],
      deck = ['tear', 'zip', 'door', 'iris'].filter(k => k !== last);
    s.wipe = hole ? 'hole' : say && say !== last ? say : deck[Math.floor(rnd(seed0 + i * 5) * deck.length)];
    last = s.wipe;
    rest = 3;
  });
}
/* 这一站周围的摆设：角上一丛长在跟前的，远处一两样，天上飘的。不抢主角，也不和它、和上一站 prev 的重样 */
function dressSet(s, prev) {
  const P = placeInfo(s.sc.pl),
    R = [],
    sd = s.seed * 3 + Math.round(s.x * 10),
    r = k => rnd(sd + k),
    near = [...(s.pics || []), ...(prev?.pics || [])].map(p => p.id),
    far = new Set([...near, world.hero?.id, ...(prev?.set || []).map(p => p.id)]),
    of = (list, k, skip = far) => {
      /* 一幕里只有一个太阳或月亮 */
      const A = (Array.isArray(list) ? list : ids(list)).filter(id => !skip.has(id) && wholeOf(id, 0) >= 0 && !(s.sc.body && SKYLY.has(id))),
        id = A[Math.floor(rnd(sd + k) * A.length)];
      if (SKYLY.has(id)) s.sc.body = 1;
      return id;
    },
    /* 这个地方长得出这首歌的那几种花草，就只用它们 */
    plants = ids(P.near).some(id => world.flora.includes(id)) ? ids(P.near).filter(id => world.flora.includes(id)) : ids(P.near).slice(0, 2),
    put = (id, o) => id && (o.near || far.add(id)) && R.push({ id, n: (o.air ? flyOf : wholeOf)(id, Math.floor(rnd(sd + R.length * 3) * 4)), ...o });
  if ((s.pics || []).some(p => SKYLY.has(p.id))) s.sc.body = 1;
  const night = s.sc.hour === 'night',
    up = P.lie === 'up' || P.lie === 'down';
  /* 角上的一丛。有的两边都有，有的只有一边，有的干干净净，别每句都一个样；接连两句不都空着 */
  const bare = s.kind === 'line' && r(20) < 0.34 && !!prev?.set?.some(p => p.near),
    both = r(21) < 0.4;
  for (const [side, k] of [
    [s.s || 1, 1],
    [-(s.s || 1), 2]
  ]) {
    if (bare || (k === 2 && !both)) continue;
    const id = of(plants, 30 + k, new Set(near)),
      id2 = of(plants, 40 + k, new Set(near));
    if (!id) continue;
    put(id2, { near: 1, c: side, y: 1.0, h: 0.27 + 0.06 * r(k), dx: 0.085, r: side * 0.2 });
    put(id, { near: 1, c: side, y: 1.03, h: 0.36 + 0.07 * r(k + 3), dx: -0.01, r: side * -0.1 });
  }
  /* 远处的 */
  if (!up) {
    put(of(P.mid, 50), { far: 1, x: 0.43 + 0.05 * r(6), h: 0.17 + 0.05 * r(7) });
    if (r(8) > 0.5) put(of(P.mid, 51), { far: 1, x: -0.18 + 0.3 * r(9), h: 0.12 });
  }
  /* 天上的。字写在上半截的，就挪到边上，不藏在字后面 */
  const busy_ = ['top', 'big', 'side', 'plate', 'note', 'card', 'letter', 'balloons'].includes(s.form) || s.kind === 'title',
    sky = night ? P.air + ' moon star moth' : P.air,
    star = (s.s || 1) * (s.form === 'band' || s.form === 'stand' ? -1 : 1),
    fly = (k, x) => put(of(sky, 50 + k), { air: 1, x, y: 0.1 + 0.1 * r(k + 1), h: 0.12 + 0.07 * r(k + 2) });
  if (s.form === 'side' || s.form === 'plate') fly(4, star * (0.06 + 0.12 * r(4)));
  else {
    fly(4, -star * (busy_ ? 0.43 + 0.05 * r(4) : 0.2 + 0.24 * r(4)));
    if (!busy_ && r(13) > 0.35) fly(7, star * (0.04 + 0.14 * r(7)));
  }
  return R;
}
bus.on('built', () => {
  planWorld();
  if (!pen.peek) needWorld();
});
/* 第 t 秒画面上看得见的几幕 */
function scenesAt(t) {
  if (!world.st.length) return [];
  const { x } = camAt(t);
  return world.sc.filter((c, i, A) => c.x0 < x + 1.1 && (!A[i + 1] || A[i + 1].x0 > x - 0.9));
}
