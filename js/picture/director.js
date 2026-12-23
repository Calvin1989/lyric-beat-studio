/* 导演：决定每一段用什么画面、每一句配什么小动画、每个词怎么动。
   规则：歌词重复的段落（比如副歌）始终用同一种画面；其余段落按歌词内容和音乐强弱挑选 */
const bare = w =>
  w
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^a-z]+|[^a-z]+$/g, '')
    .replace(/in'$/, 'ing')
    .replace(/'(s|ll|d|re|ve|m)$/, '');
let plan = { groups: [], secs: [] };
/* 画面和小动画选定后就记在每一句上（pick、ai），之后改时间、改字都不会牵动别的句子 */
function direct() {
  const secs = [];
  for (const x of show) {
    let s = secs[secs.length - 1];
    if (!s || s.id !== x.sec) secs.push((s = { id: x.sec, L: [] }));
    s.L.push(x);
  }
  const loud = (a, b) => {
    let s = 0,
      n = 0;
    for (let i = (a * 100) | 0; i < b * 100 && i < peaks.length; i += 5) {
      s += peaks[i];
      n++;
    }
    return n ? s / n : 0;
  };
  if (show.some(x => S.lines[x.i].pick == null)) {
    for (const s of secs) {
      s.keys = new Set(s.L.map(x => keyOf(S.lines[x.i].text)));
      s.txt = s.L.map(x => S.lines[x.i].text).join(' ');
      s.zh = s.L.map(x => S.lines[x.i].tr || '').join(' ') + (cjn(s.txt) ? s.txt : '');
      s.e = loud(s.L[0].t, s.L[s.L.length - 1].end);
      s.had = s.L.map(x => S.lines[x.i].pick).find(p => p != null);
    }
    const es = secs.map(s => s.e),
      lo = Math.min(...es),
      hiE = Math.max(...es),
      G = [],
      seed = S.seed || 0;
    for (const s of secs) {
      s.n = hiE - lo > 0.02 ? ((s.e - lo) / (hiE - lo)) * 2 - 1 : 0;
      let q = G.find(q => {
        const c = [...s.keys].filter(k => q.keys.has(k)).length;
        return c >= 2 && c >= Math.min(s.keys.size, q.keys.size) * 0.5;
      });
      if (!q) G.push((q = { keys: new Set(), secs: [] }));
      s.keys.forEach(k => q.keys.add(k));
      q.secs.push(s);
      s.g = q;
    }
    const used = {},
      words = s => (s.txt.match(/[\w'’]+/g) || []).map(bare),
      had = q => q.secs.map(s => s.had).find(p => p != null);
    G.map((q, i) => ({ q, i }))
      .sort((a, b) => (had(b.q) != null) - (had(a.q) != null) || b.q.secs.length - a.q.secs.length || a.i - b.i)
      .forEach(({ q, i }) => {
        if (had(q) != null) {
          q.st = had(q);
          used[q.st] = (used[q.st] || 0) + 1;
          return;
        }
        const ws = q.secs.flatMap(words),
          zh = q.secs.map(s => s.zh).join(' '),
          en = q.secs.reduce((a, s) => a + s.n, 0) / q.secs.length,
          sol = SOLEMN.test(q.secs.map(s => s.txt).join(' ')) || SOLEMN_ZH.test(zh),
          rep = q.secs.length > 1 ? 0.4 : 0;
        let best = -1e9;
        const han = q.secs.some(s => cjn(s.txt) > s.txt.length * 0.4);
        SCENES.forEach((c, k) => {
          if (c.key || c.own || (c.zh_ && !han)) return;
          const hit = ws.filter(w => c.en.test(w)).length / q.secs.length + ((zh.match(c.zh) || []).length * 0.5) / q.secs.length,
            near_ = secs.some(
              (s, j) => s.g === q && [secs[j - 1], secs[j + 1]].some(o => o && o.g !== q && (o.had ?? o.g.st) === k)
            );
          const v =
            Math.log2(1 + hit) * 1.1 +
            c.mood * (sol ? -1.2 : en * 0.8 + rep) +
            (c.zh_ ? 0.7 : 0) -
            (used[k] || 0) * 1.1 -
            (!used[k] && Object.keys(used).length >= 5 ? 1.8 : 0) -
            (near_ ? 3 : 0) +
            rnd(k * 7 + i * 3 + S.ttl.length + seed * 31) * (seed ? 1.6 : 0.25);
          if (v > best) {
            best = v;
            q.st = k;
          }
        });
        used[q.st] = (used[q.st] || 0) + 1;
      });
    for (const s of secs) s.st = s.had ?? s.g.st;
  }
  for (const s of secs) {
    lastOf(s.L).fin = true;
    for (const x of s.L) x.pair = SCENES[S.lines[x.i].style ?? S.lines[x.i].pick ?? s.st]?.pair;
  }
  secs.forEach((s, j) => {
    const a = s.L[0].t,
      z = secs[j + 1] ? secs[j + 1].L[0].t : Math.min(dur, s.L[s.L.length - 1].end + 2);
    for (const x of s.L) {
      x.s0 = a;
      x.s1 = z;
      x.cho = !!S.lines[x.i].cho;
      const em = S.lines[x.i].em || {};
      x.W.forEach((w, k) => (w.em = em[k] || null));
    }
  });
  mixFx(secs, loud);
  let last = '';
  for (const s of secs)
    for (const x of s.L) {
      const Ln = S.lines[x.i],
        sol = SOLEMN.test(Ln.text) || SOLEMN_ZH.test(Ln.tr || '');
      x.auto = Ln.pick ?? s.st;
      x.st = Ln.style != null ? Ln.style : S.style === 'auto' ? x.auto : +S.style;
      for (const w of x.W) {
        w.fx = null;
        if (S.moves === false) continue;
        const b = bare(w.w),
          m = MOVES.find(m => m[1].test(b));
        if (m && !(sol && m[0] !== 'fade')) w.fx = m[0];
      }
      x.ai = Ln.ai ?? (sol ? '' : findIcon(Ln, x, last));
      last = x.ai;
      x.m = null;
      const id = Ln.icon || x.ai;
      if (id === 'none' || !id || (S.icons === false && !Ln.icon)) continue;
      const f = WORDS.find(w => w[0] === id);
      let k = f ? x.W.findIndex(w => f[2].test(bare(w.w))) : -1;
      if (k < 0 && f) {
        const z = (Ln.tr || '') + (cjn(Ln.text) ? Ln.text : ''),
          p = z.search(f[3]);
        if (p >= 0) k = Math.min(x.W.length - 1, Math.floor((p / z.length) * x.W.length));
      }
      k = Math.max(0, k);
      x.m = { id, mode: f ? f[1] : 'pop', wi: k, t: x.W[k]?.t ?? x.t };
    }
  plan = { secs };
}
function findIcon(Ln, x, last) {
  let c = [];
  for (const w of x.W) {
    const b = bare(w.w);
    WORDS.forEach((f, r) => {
      if (f[2].test(b)) c.push([f[0], (WEAK.test(b) ? 1 : 3) - (f[0] === last ? 1.5 : 0) - r * 0.001]);
    });
  }
  if (!c.some(q => q[1] > 1)) {
    const z = (Ln.tr || '') + (cjn(Ln.text) ? Ln.text : '');
    WORDS.forEach((f, r) => {
      if (f[3].test(z)) c.push([f[0], 1.6 - (f[0] === last ? 1.5 : 0) - r * 0.001]);
    });
  }
  c.sort((a, b) => b[1] - a[1]);
  return c[0] && c[0][1] > 0.4 ? c[0][0] : '';
}
/* 认副歌：歌词重复出现的段落里，重复次数多、声音又大的那一组 */
function markChorus() {
  const secs = [];
  for (const x of show) {
    let s = secs[secs.length - 1];
    if (!s || s.id !== x.sec) secs.push((s = { id: x.sec, L: [], keys: new Set() }));
    s.L.push(x);
    s.keys.add(keyOf(S.lines[x.i].text));
  }
  const G = [];
  for (const s of secs) {
    let e = 0,
      n = 0;
    for (let i = (s.L[0].t * 100) | 0; i < s.L[s.L.length - 1].end * 100 && i < peaks.length; i += 5) {
      e += peaks[i];
      n++;
    }
    s.e = n ? e / n : 0;
    const q = G.find(q => {
      const c = [...s.keys].filter(k => q.keys.has(k)).length;
      return c >= 2 && c >= Math.min(s.keys.size, q.keys.size) * 0.5;
    });
    if (q) {
      q.secs.push(s);
      s.keys.forEach(k => q.keys.add(k));
    } else G.push({ keys: new Set(s.keys), secs: [s] });
  }
  const top = Math.max(0.001, ...secs.map(s => s.e)),
    C = G.filter(q => q.secs.length > 1)
      .map(q => ({ q, v: Math.min(4, q.secs.length) + (3 * q.secs.reduce((a, s) => a + s.e, 0)) / q.secs.length / top }))
      .sort((a, b) => b.v - a.v)[0];
  for (const x of show) S.lines[x.i].cho = !!C && C.q.secs.some(s => s.id === x.sec);
  return !!C;
}
/* 把现在的选择记下来 */
function keepPicks() {
  for (const x of show) {
    const L = S.lines[x.i];
    if (L.pick == null) L.pick = x.auto;
    if (L.ai == null) L.ai = x.ai;
    if (!L.fx) L.fx = x.fxa;
  }
  if (show.length && show.every(x => S.lines[x.i].cho == null)) markChorus();
}
/* 太常见的词，只有在一句里没有更具体的词时才用 */
const WEAK =
  /^(time|times|see|saw|look|looks|looked|looking|always|wait\w*|call|called|hold|holding|tonight|fall|run|room|play|read|late|hot|power|wake|down|bright|class|town|street|fun|night|nights|world)$/;

bus.on('built', direct);
bus.on('settled', keepPicks);
