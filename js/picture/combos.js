/* 一键花样：把“怎么出场、字的样子、怎么排”配成一套。ly 写几种，就在几句之间轮着用。
   mood 正数给热闹的段落，负数给安静的。zh 只给中文歌自动用；seal 会在一段的末尾盖章落款。想加一套，照着写一行 */
const COMBOS = [
  { id: 'poster', n: '海报冲击', mo: 'slam', lk: 'plain', ly: ['fill', 'tower'], mood: 1 },
  { id: 'jelly', n: '弹跳贴纸', mo: 'jelly', lk: 'sticker', ly: ['toss', 'block'], mood: 0.7 },
  { id: 'neon', n: '霓虹打字', mo: 'type', lk: 'neon', ly: ['block', 'left'], mood: 0.5 },
  { id: 'glitch', n: '故障电子', mo: 'glitch', lk: 'print', ly: ['left', 'fill'], mood: 0.9 },
  { id: 'block3d', n: '立体掉落', mo: 'fall', lk: 'solid', ly: ['tower', 'sides'], mood: 0.6 },
  { id: 'letter', n: '温柔手写', mo: 'ink', lk: 'plain', ly: ['block', 'steps'], mood: -0.7 },
  { id: 'hollow', n: '空心升起', mo: 'curtain', lk: 'hollow', ly: ['sides', 'fill'], mood: -0.1 },
  { id: 'solo', n: '一词一屏', mo: 'zoom', lk: 'plain', ly: ['single'], mood: 0.8 },
  { id: 'track', n: '镜头滑行', mo: 'slide', lk: 'grad', ly: ['track'], mood: 0.2 },
  { id: 'arch', n: '弧线翻牌', mo: 'flip', lk: 'long', ly: ['arc', 'block'], mood: 0.2 },
  { id: 'ocean', n: '波浪轻晃', mo: 'wave', lk: 'grad', ly: ['snake', 'arc'], mood: -0.2 },
  { id: 'collage', n: '剪报拼贴', mo: 'pop', lk: 'paper', ly: ['toss', 'left'], mood: 0.5 },
  { id: 'karaoke', n: '卡拉OK', mo: 'sing', lk: 'double', ly: ['block'], mood: 0 },
  { id: 'dust', n: '星尘聚拢', mo: 'gather', lk: 'plain', ly: ['block', 'arc'], mood: -0.5 },
  { id: 'marker', n: '荧光笔记', mo: 'rise', lk: 'marker', ly: ['left', 'steps'], mood: -0.2 },
  { id: 'reel', n: '滚动片尾', mo: 'focus', lk: 'plain', ly: ['reel'], mood: -0.6 },
  { id: 'big', n: '一字千斤', mo: 'swing', lk: 'chrome', ly: ['key', 'tower'], mood: 0.4 },
  { id: 'echo', n: '重影律动', mo: 'hop', lk: 'echo', ly: ['block', 'sides'], mood: 0.8 },
  { id: 'maobi', n: '毛笔挥毫', mo: 'strokes', lk: 'brush', ly: ['block', 'column'], mood: -0.2, zh: true, seal: true },
  { id: 'mail', n: '竖排书信', mo: 'strokes', lk: 'brush', ly: ['column'], mood: -0.7, zh: true, seal: true },
  { id: 'stamp', n: '印章题字', mo: 'press', lk: 'seal', ly: ['block', 'sides'], mood: 0.5, zh: true },
  { id: 'none', n: '跟着背景走', mo: null, lk: 'plain', ly: ['block'], mood: 0 }
];
/* 单独改过的三样：mo 怎么出场，lk 字的样子，ly 怎么排。takeFx 把 x 里认识的抄到 o 上 */
const FX = { mo: MOTIONS, lk: LOOKS, ly: LAYOUTS };
function takeFx(x, o) {
  for (const k in FX) if (typeof x[k] === 'string' && Object.hasOwn(FX[k], x[k])) o[k] = x[k];
}
const comboOf = id => COMBOS.find(c => c.id === id);
/* 这一句最终用什么：单独改过的优先，其次是选的一套，最后是自动搭配的 */
function fxOf(L, kind) {
  const x = L.fx || S.lines[L.i] || {},
    c = comboOf(x.cb) || comboOf(L.fxa) || comboOf(x.fx) || comboOf('none');
  return {
    mo: MOTIONS[x.mo] ? x.mo : c.mo || kind || 'rise',
    /* 水墨、信笺这类画面，没另外指定就写毛笔字 */ lk: LOOKS[x.lk] ? x.lk : c.id === 'none' && kind === 'strokes' ? 'brush' : c.lk,
    ly: LAYOUTS[x.ly] ? x.ly : c.ly[(L.n || 0) % c.ly.length],
    id: c.id
  };
}
/* 自动混搭：歌词重复的段落用同一套；其余按音量和歌词气氛挑，相邻的段落不重样 */
function mixFx(secs, loud) {
  if (!secs.length || secs.every(s => s.L.every(x => S.lines[x.i].fx))) {
    for (const s of secs) for (const x of s.L) x.fxa = S.lines[x.i].fx;
    return;
  }
  const G = [];
  for (const s of secs) {
    const ks = new Set(s.L.map(x => keyOf(S.lines[x.i].text))),
      e = loud(s.L[0].t, lastOf(s.L).end),
      txt_ = s.L.map(x => S.lines[x.i].text + ' ' + (S.lines[x.i].tr || '')).join(' '),
      had = s.L.map(x => S.lines[x.i].fx).find(Boolean);
    let q = G.find(q => {
      const c = [...ks].filter(k => q.keys.has(k)).length;
      return c >= 2 && c >= Math.min(ks.size, q.keys.size) * 0.5;
    });
    if (!q) G.push((q = { keys: new Set(), secs: [], e: 0, sad: 0, zh: false, pair: null }));
    ks.forEach(k => q.keys.add(k));
    q.secs.push(s);
    q.e += e;
    q.sad += SOLEMN.test(txt_) || SOLEMN_ZH.test(txt_) ? 1 : 0;
    q.zh = q.zh || cjn(txt_) > txt_.length * 0.4;
    q.pair = q.pair || s.L[0].pair;
    q.id = q.id || had;
    s.gx = q;
  }
  const E = G.map(q => q.e / q.secs.length),
    lo = Math.min(...E),
    hi_ = Math.max(...E),
    used = {},
    seed = S.fseed || 0;
  for (const q of G) if (q.id) used[q.id] = 1;
  G.forEach((q, i) => {
    if (q.id) return;
    const e = hi_ - lo > 0.02 ? ((E[i] - lo) / (hi_ - lo)) * 2 - 1 : 0,
      m = q.sad ? -0.8 : e * 0.8 + (q.secs.length > 1 ? 0.2 : 0);
    if (q.pair) {
      q.id = q.pair;
      used[q.id] = (used[q.id] || 0) + 1;
      return;
    }
    let best = -1e9;
    COMBOS.forEach((c, k) => {
      if (c.id === 'none' || (c.zh && !q.zh)) return;
      const v =
        -Math.abs(c.mood - m) * 1.1 -
        (used[c.id] || 0) * 2.4 +
        (c.zh ? 0.5 : 0) +
        rnd(k * 13 + i * 7 + S.lines.length + seed * 37) * (seed ? 1.5 : 0.9);
      if (v > best) {
        best = v;
        q.id = c.id;
      }
    });
    used[q.id] = (used[q.id] || 0) + 1;
  });
  for (const s of secs) for (const x of s.L) x.fxa = S.lines[x.i].fx || s.gx.id;
}
