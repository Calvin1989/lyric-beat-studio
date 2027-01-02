/* 自动对齐：按需载入 engine/ 里的模型，把歌曲和歌词交给后台线程，再把结果写回每一句 */
let engineP = null,
  runNo = 0;
const PARTS = 12;
const addScript = u =>
  new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = u;
    s.onload = () => {
      s.remove();
      ok();
    };
    s.onerror = () => no(Error('load ' + u));
    document.head.append(s);
  });
/* 在线版下载模型：边下边报下了多少；半天没动静或者断了，自动再试两次 */
async function getScript(u, on) {
  for (let n = 0; ; n++)
    try {
      if (!on) return await addScript(u);
      const stop_ = new AbortController();
      let z = 0,
        idle = 0;
      const wake = () => {
        clearTimeout(idle);
        idle = setTimeout(() => stop_.abort(), 30000);
      };
      wake();
      try {
        const r = await fetch(u, { signal: stop_.signal });
        if (!r.ok) throw Error(r.status);
        const q = r.body.getReader(),
          P = [];
        for (;;) {
          const { done, value } = await q.read();
          if (done) break;
          wake();
          P.push(value);
          on((z += value.length));
        }
        const b = URL.createObjectURL(new Blob(P, { type: 'text/javascript' }));
        try {
          return await addScript(b);
        } finally {
          URL.revokeObjectURL(b);
        }
      } finally {
        clearTimeout(idle);
      }
    } catch (e) {
      if (!canKeep || n > 1) throw Error('load ' + u);
      await new Promise(r => setTimeout(r, 1000 + n * 3000));
    }
}
/* 每一块多大，单位是字节。大多数一样，只记不一样的 */
const PART_Z = { 'part-4': 2971549, 'part-5': 5065364, 'part-11': 3784411, 'zh-11': 4618690 },
  partSize = f => PART_Z[f.replace(/^engine\/|\.js$/g, '')] || 5600031;
const send = (w, m, tr, on) =>
  new Promise((ok, no) => {
    w.onmessage = ({ data: d }) => (d.type === 'progress' ? on && on(d.v, d.s) : d.type === 'error' ? no(Error(d.m)) : ok(d));
    w.onerror = e => no(Error(e.message || 'worker'));
    w.postMessage(m, tr);
  });
/* 一次只处理一个请求：取消后重来时，旧结果不会被当成新结果 */
let turn = Promise.resolve();
const queue_ = fn => {
    const p = turn.then(fn);
    turn = p.catch(() => {});
    return p;
  },
  ask = (w, m, tr, on) => queue_(() => send(w, m, tr, on));
/* 帮手：电脑够好时多开一两个后台线程，把歌切成几段同时听，听完拼起来。手机、配置低的不开，免得内存不够。
   出了任何问题就把它们关掉，还是一个线程慢慢听 */
let crew = null;
const crewMax = () => {
  const c = navigator.hardwareConcurrency || 2,
    m = navigator.deviceMemory || 4;
  return navigator.userAgentData?.mobile || matchMedia('(pointer:coarse)').matches ? 0 : c >= 8 && m >= 8 ? 2 : c >= 4 && m >= 4 ? 1 : 0;
};
const dropCrew = () => {
  for (const w of crew || []) w.terminate();
  crew = [];
};
const newWorker = () =>
  new Worker(URL.createObjectURL(new Blob([[ENGINE.runtime, bits, fft, scribe, ALIGNER_SRC].join('\n')], { type: 'text/javascript' })));
/* 模型也给每个帮手一份 */
async function armCrew(m, zh) {
  if (!crew) {
    crew = [];
    for (let i = crewMax(); i > 0; i--) {
      const w = newWorker();
      crew.push(w);
      await send(w, { type: 'init', tokens: ENGINE.tokens }, []);
    }
  }
  for (const w of crew) {
    if (zh && !w.zh) await send(w, { type: 'zh', tokens: ENGINE.zh.tokens, same: ENGINE.zh.same }, []);
    w.zh = w.zh || zh;
    await send(w, { type: 'model', ...m }, []);
  }
}
/* 这首歌要用哪几个模型：看歌词里汉字和英文词各有多少，混唱就两个都用 */
function langsOf(L = S.lines) {
  let z = 0,
    e = 0;
  for (const x of L)
    if (!/[\u3040-\u30ff\uac00-\ud7af]/.test(x.text)) {
      z += (x.text.match(/[\u3400-\u9fff]/g) || []).length;
      e += (x.text.match(/[a-z][a-z']*/gi) || []).length;
    }
  const n = z + e || 1,
    r = [];
  if (z >= 2 && z / n > 0.04) r.push('zh');
  if (e >= 2 && e / n > 0.04) r.push('en');
  return r.join('+') || (z ? 'zh' : 'en');
}
const known = t => !/[\u3040-\u30ff\uac00-\ud7af]/.test(t) && (lat(t) > 2 || cjn(t) > 1);
/* 至少一半的句子是中文或英文才自动对；日文、韩文要自己跟着点 */
const canHear = (L = S.lines) => L.filter(x => known(x.text)).length >= L.length * 0.5;
/* 有没有人声。没人唱的地方，几秒钟才冒出一个字，还很含糊；再难听清的歌也比这多 */
const noVoice = W => W.length < 3 || (W.length / dur < 0.15 && W.reduce((a, w) => a + w.p, 0) / W.length < 0.5);
/* 后台线程分两步准备：只对词不用模型，马上就能用；要重新听歌时才载入模型，而且只载入这首歌要用的 */
let zhP = null;
const got = {};
function helper(langs = '') {
  engineP =
    engineP ||
    (async () => {
      await getScript('engine/runtime.js');
      const w = newWorker();
      await ask(w, { type: 'init', tokens: ENGINE.tokens }, []);
      return w;
    })().catch(e => {
      engineP = null;
      throw e;
    });
  if (!langs.includes('zh')) return engineP;
  return (
    zhP ||
    (zhP = engineP
      .then(async w => {
        await getScript('engine/zh.js');
        await ask(w, { type: 'zh', tokens: ENGINE.zh.tokens, same: ENGINE.zh.same }, []);
        return w;
      })
      .catch(e => {
        zhP = null;
        throw e;
      }))
  );
}
/* 这几种语言要用的模型文件，已经载入过的不算。分人声的哪种语言都要 */
const ZH_PARTS = 12,
  modelFiles = langs => {
    const F = (a, b, k = 'part') => Array.from({ length: b - a }, (_, i) => `engine/${k}-${a + i}.js`);
    return [...(got.sep ? [] : F(5, PARTS)), ...(langs.includes('en') && !got.en ? F(0, 5) : []), ...(langs.includes('zh') && !got.zh ? F(0, ZH_PARTS, 'zh') : [])];
  };
/* 开始之前告诉人还要下载多少 MB。下过的、不用下的是 0 */
async function modelMB(langs) {
  const F = modelFiles(langs),
    had = await Promise.all(F.map(modelKept));
  return Math.round(F.reduce((a, f, i) => a + (had[i] ? 0 : partSize(f)), 0) / 1e6);
}
let modelP = Promise.resolve(),
  loading = false; /* 有人等着用模型。点了取消就不再往下下载，也不再报进度 */
function engine(langs) {
  loading = true;
  return (modelP = modelP
    .catch(() => {})
    .then(async () => {
      const w = await helper(langs),
        F_ = modelFiles(langs),
        m = {};
      if (!F_.length) return w;
      const first = !(await modelKept(F_[F_.length - 1]));
      if (first) holdOn();
      const all = F_.reduce((a, f) => a + partSize(f), 0),
        mb = v => Math.round(v / 1e6);
      let done = 0;
      const t0 = performance.now(),
        /* 下了几秒，速度稳了，再说还要等多久 */
        left = z => {
          const s = (performance.now() - t0) / 1000,
            r = (s * (all - z)) / z;
          return s < 5 || !z || r < 5 ? '' : `，大约还要 ${r > 90 ? Math.ceil(r / 60) + ' 分钟' : Math.ceil(r) + ' 秒'}`;
        };
      for (const f of F_) {
        if (!loading) throw Error('stopped');
        const on = z =>
          loading &&
          job(
            first ? `第一次用，正在下载识别模型 ${mb(done + z)} / ${mb(all)} MB${left(done + z)}` : '正在载入识别模型',
            (0.3 * (done + z)) / all
          );
        on(0);
        await getScript(f, first && on);
        done += partSize(f);
      }
      if (loading) job('正在启动识别模型', 0.3);
      const has = k => ENGINE.parts.some(p => p[0] === k);
      for (const [k, n] of [
        ['wasm', 'wasm'],
        ['sep', 'sep'],
        ['en', 'model'],
        ['zh', 'zh']
      ])
        if (has(n)) m[k] = ENGINE.parts.filter(p => p[0] === n).map(p => p[1]);
      ENGINE.parts = [];
      await Promise.all([
        ask(w, { type: 'model', ...m }, []),
        armCrew(m, langs.includes('zh')).catch(e => {
          console.warn(e);
          dropCrew();
        })
      ]);
      for (const k in m) got[k] = true;
      return w;
    })
    .catch(e => {
      if (window.ENGINE) ENGINE.parts = [];
      throw e;
    }));
}
let songKey = 0,
  heard = 0;
/* 正在听的这一遍。点了取消先停在原地：还是这首歌就接着听，不用从头来；换了歌、换了语言就彻底不要 */
let hearing = null;
const tell = type => hearing && hearing.w && [hearing.w, ...(hearing.crew || [])].forEach(w => w.postMessage({ type }));
function dropHearing() {
  if (!hearing) return;
  hearing.dead = true;
  tell('stop');
  hearing = null;
}
/* 换了歌，之前听的结果作废 */
function forgetHeard() {
  dropHearing();
  bus.emit('vocals', null);
  songKey++;
  heard = 0;
}
/* 停掉正在进行的识别 */
function cancelRun() {
  runNo++;
  loading = false;
  setWorking(false);
  if (!hearing) return;
  hearing.held = true;
  hearing.on = null;
  tell('hold');
}
/* 把整首歌听一遍，结果留在后台线程里，也存进浏览器 */
function hearAll(w, langs, on) {
  const k = songKey;
  if (hearing) {
    hearing.on = on;
    hearing.held = false;
    tell('go');
    return hearing.p;
  }
  const h = (hearing = { langs, on, held: false, dead: false, w: null });
  h.p = (async () => {
    try {
      const name = S.file,
        total = dur,
        team = crew && total > 80 ? crew.slice(0, Math.floor(total / 40) - 1) : [];
      if (team.length) {
        const q = await hearTeam([w, ...team], h, langs, total).catch(e => {
          if (h.dead || e.message === 'stopped') throw e;
          console.warn(e);
          dropCrew();
          return null;
        });
        if (q) {
          if (h.dead) throw Error('stopped');
          await ask(w, { type: 'recall', key: k, T: q.T, lp: q.lp.slice().buffer, langs }, []);
          if (h.dead) throw Error('stopped');
          heard = k;
          bus.emit('vocals', q.voc);
          if (!S.demo) keepFile('heard', { file: name, dur: total, cut: S.seg, langs, T: q.T, lp: new Blob([q.lp]) });
          return;
        }
      }
      const c = await cutAudio(0, dur);
      while (h.held && !h.dead) await new Promise(r => setTimeout(r, 80));
      await turn;
      if (h.dead) throw Error('stopped');
      h.w = w;
      const q = await ask(
        w,
        { type: 'hear', key: k, keep: !S.demo, langs, ...c },
        [c.x.buffer, c.L.buffer, c.R.buffer],
        (v, s) => h.on && h.on(v, s)
      );
      if (h.dead) throw Error('stopped');
      heard = k;
      bus.emit('vocals', q.voc);
      if (q.keep) keepFile('heard', { file: name, dur, cut: S.seg, langs, T: q.T, lp: new Blob([q.keep]) });
    } finally {
      if (hearing === h) hearing = null;
    }
  })();
  h.p.catch(() => {});
  return h.p;
}
/* 几个线程一起听。每一段前后多听几秒，拼的时候再去掉，接缝那里才不会漏字 */
const LAP = 4;
async function hearTeam(W, h, langs, total) {
  const n = W.length,
    /* 接缝都落在整 20 秒上，换算成格数、采样数都是整数 */
    cut = Array.from({ length: n + 1 }, (_, i) => (i === n ? total : Math.round((total * i) / n / 20) * 20)),
    P = W.map((w, i) => ({ w, a: cut[i], b: cut[i + 1], from: Math.max(0, cut[i] - LAP), v: 0 }));
  for (const p of P) p.c = await cutAudio(p.from, Math.min(total, p.b + LAP));
  while (h.held && !h.dead) await new Promise(r => setTimeout(r, 80));
  await queue_(async () => {
    if (h.dead) throw Error('stopped');
    h.w = W[0];
    h.crew = W.slice(1);
    await Promise.all(
      P.map(async p => {
        const { x, L, R } = p.c;
        p.c = null;
        p.q = await send(p.w, { type: 'hear', key: -1, keep: true, langs, x, L, R }, [x.buffer, L.buffer, R.buffer], (v, s) => {
          p.v = v;
          if (h.on) h.on(P.reduce((a, q) => a + q.v, 0) / n, s);
        });
      })
    );
  });
  /* 拼起来：每秒 25 格，人声每秒 16000 个采样 */
  const V = P[0].q.keep.length / P[0].q.T,
    part = (p, A, r, last) => A.subarray(Math.round((p.a - p.from) * r), last ? A.length : Math.round((p.b - p.from) * r)),
    join = (C, L) => {
      const o = new C(L.reduce((s, q) => s + q.length, 0));
      L.reduce((at, q) => (o.set(q, at), at + q.length), 0);
      return o;
    },
    lp = join(
      Uint8Array,
      P.map((p, i) => part(p, p.q.keep, 25 * V, i === n - 1))
    ),
    voc = join(
      Int16Array,
      P.map((p, i) => part(p, p.q.voc, VOC_R, i === n - 1))
    );
  return { lp, voc, T: lp.length / V };
}
/* 取一段声音交给后台线程：16kHz 单声道给识别用，44.1kHz 双声道给人声分离用 */
async function cutAudio(a, b) {
  const get = async (ch, R) => {
    const o = new OfflineAudioContext(ch, Math.max(1, Math.ceil((b - a) * R)), R),
      s = o.createBufferSource();
    s.buffer = buf;
    s.connect(o.destination);
    s.start(0, a);
    return o.startRendering();
  };
  const m = await get(1, 16000),
    st = await get(2, 44100);
  return { x: m.getChannelData(0).slice(), L: st.getChannelData(0).slice(), R: st.getChannelData(1).slice() };
}
/* 听歌的结果存在浏览器里，下次打开同一首歌直接取出来用 */
async function recall(w) {
  if (heard === songKey) return true;
  const k = songKey,
    h = await keptFile('heard');
  if (!h || h.file !== S.file || Math.abs(h.dur - dur) > 0.05 || !sameCut(h.cut, S.seg) || k !== songKey) return false;
  const lp = await h.lp.arrayBuffer();
  const langs = h.langs || 'en';
  await helper(langs);
  await ask(w, { type: 'recall', key: k, T: h.T, lp, langs }, [lp]);
  if (k !== songKey) return false;
  heard = k;
  return true;
}
/* 没有歌词，把整首歌听一遍，写出听到的字。每个字是什么样见 scribe.js */
async function hearWords(langs, on) {
  if (hearing && hearing.langs !== langs) dropHearing();
  const me = runNo;
  let w = await helper(langs);
  const get = () => ask(w, { type: 'write', key: songKey, langs }, []);
  /* 听过的不用再听一遍 */
  if (!hearing && (await recall(w))) {
    const q = await get();
    if (q.W) return q.W;
  }
  if (me !== runNo) throw Error('stopped');
  w = await engine(langs);
  await hearAll(w, langs, on);
  return (await get()).W || [];
}
/* 刚听过这首歌，把听到的字写出来，拿去和歌词比。写不出来就算了，不耽误别的 */
async function heardWords() {
  if (heard !== songKey) return null;
  try {
    return (await ask(await helper(), { type: 'write', key: songKey }, [])).W || null;
  } catch (e) {
    console.warn(e);
    return null;
  }
}
/* 按 jobs 对词。already 为真时只用已经听过的结果，没有就返回 null，绝不让人等 */
async function listen(jobs, { already = false, near: near_ = false, on, alive = () => true } = {}) {
  const langs = langsOf();
  if (already && hearing) return null;
  /* 停在半路的那一遍，这次用不上就让开，别挡着后面的请求 */
  if (hearing && (near_ || !langs.split('+').every(l => hearing.langs.includes(l)))) dropHearing();
  let w = await helper(langs);
  const k = songKey;
  if (await recall(w)) {
    const q = await ask(w, { type: 'align', key: k, jobs, langs }, []);
    if (q.r) return q.r;
  }
  if (already) return null;
  /* 还没开始下载就点了取消 */
  if (!alive()) throw Error('stopped');
  w = await engine(langs);
  if (near_) {
    const a = Math.max(0, Math.min(...jobs.map(j => j.a)) - 3),
      b = Math.min(dur, Math.max(...jobs.map(j => j.b)) + 3),
      c = await cutAudio(a, b),
      q = await ask(
        w,
        {
          type: 'align',
          key: 'cut' + Math.random(),
          langs,
          ...c,
          jobs: jobs.map(j => ({ ...j, a: j.a - a, b: j.b - a, prior: j.prior && j.prior.map(t => (t == null ? null : t - a)) }))
        },
        [c.x.buffer, c.L.buffer, c.R.buffer],
        on
      );
    return q.r && q.r.map(r => r && { st: r.st.map(t => (t == null ? null : t + a)), sc: r.sc });
  }
  /* 载入模型的时候已经点了取消，就不用听了 */
  if (!alive()) throw Error('stopped');
  await hearAll(w, langs, on);
  const q = await ask(w, { type: 'align', key: k, jobs, langs }, []);
  return q.r;
}
const wordsOf = L => toks(L.text).map(t => t.w) /* 得分低于这条线就算没听清。中文模型给分的松紧不一样，单独定 */,
  weakAt = t => (cjn(t) > lat(t) / 4 ? -5.2 : -6);
/* 把识别结果写回第 a 到第 b 句，不碰别的句子 */
function writeBack(L, a, b, r, lo, hi) {
  const wt = [],
    sc = [];
  let q = 0;
  for (let i = a; i <= b; i++) {
    const n = toks(L[i].text).length;
    wt.push(r.st.slice(q, q + n).map(t => (t == null ? null : Math.max(0, t - 0.03 - S.off))));
    sc.push(r.sc.slice(q, q + n).filter((_, k) => r.st[q + k] != null));
    q += n;
  }
  let prev = lo - S.off;
  for (let i = a; i <= b; i++) {
    const l = L[i],
      w = wt[i - a],
      f = w.findIndex(t => t != null),
      c = sc[i - a];
    l.end = null;
    l.e = null;
    l.fix = false;
    delete l.pin;
    if (f < 0) {
      const nx =
        wt
          .slice(i - a + 1)
          .map(z => z.find(t => t != null))
          .find(t => t != null) ?? hi - S.off;
      l.t = Math.min((prev + nx) / 2, prev + 2);
      l.wt = null;
      l.weak = true;
      continue;
    }
    l.t = Math.max(prev, w[f] - f * 0.18);
    for (let k = 0; k < f; k++) w[k] = l.t + k * 0.12;
    w.forEach((t, k) => {
      if (t == null) w[k] = w[k - 1] + 0.12;
    });
    /* 唱的和写的不一样时，对不上的几个字会被甩到老远，收回来 */
    const lost = gather(w, prev);
    if (lost) l.t = w[0];
    l.wt = w;
    l.heard = true;
    l.weak = lost > w.length * 0.3 || c.reduce((x, y) => x + y, 0) / c.length < weakAt(l.text);
    prev = w[w.length - 1];
  }
}
const lastW = x => (x.wt && x.wt.length ? x.wt[x.wt.length - 1] : x.t) + S.off;
const failed = (e, only) => {
  console.warn(e);
  say(
    /load/.test(e.message)
      ? canKeep
        ? '识别模型没有下载完，请检查网络，再试一次。'
        : '识别模型没有载入，请确认 engine 文件夹完整，再试一次。'
      : only
        ? '这一段没有对上，试试“跟唱打点”。'
        : '自动对齐没有成功，可以再试一次，或用“逐句打点”。',
    1
  );
};
/* 第 i 到 j 句能在哪一段声音里找：前一句有时间的后面，后一句有时间的前面 */
function spanOf(L, i, j) {
  const p = L.slice(0, i)
      .reverse()
      .find(x => x.t != null),
    n = L.slice(j + 1).find(x => x.t != null);
  return { i, j, a: p ? lastW(p) + 0.08 : 0, b: n ? n.t + S.off : dur };
}
const spanJobs = (L, spans) => spans.map(q => ({ words: L.slice(q.i, q.j + 1).flatMap(wordsOf), a: q.a, b: q.b }));
/* 听出来的有多吻合，越大越好。低于 -13 就是没听出来 */
const scoreOf = r => {
    const q = r ? r.sc.filter((_, k) => r.st[k] != null) : [];
    return q.length ? q.reduce((x, y) => x + y, 0) / q.length : -99;
  },
  heardWell = r => scoreOf(r) >= -13;
/* 听歌的进度。me 是第几次，后来又开了新的，旧的就不再报 */
const telling = me => (v, n) => me === runNo && job(n, 0.3 + 0.7 * v);
function beginRun() {
  setWorking(true);
  refreshState();
}
function endRun(me) {
  if (me !== runNo) return;
  setWorking(false);
  job('');
  refreshState();
}
/* 歌词是整首的，声音只有一段：听完看这一段唱的是哪几句，别的先收起来。返回 [头, 尾]，没认出来是 null */
async function findPart(me) {
  const langs = langsOf(),
    L = S.lines;
  await hearWords(langs, telling(me));
  if (me !== runNo || L !== S.lines) return null;
  const q = await ask(await helper(langs), { type: 'where', key: songKey, lines: L.map(wordsOf) }, []);
  if (me !== runNo || L !== S.lines) return null;
  if (q.miss || q.v < 2) {
    bus.emit('lost');
    return null;
  }
  S.loose = false;
  if (q.j - q.i + 1 === L.length) S.full = '';
  S.lines = L.slice(q.i, q.j + 1);
  return [q.i, q.j];
}
/* only 为空时对整首歌，已确认的句子保持不动；给了 [头, 尾] 就只对这几句；
   给了 some（一组句子编号）就只对这些，别的一概不动。
   join 为真时和放歌词算作同一步，撤销一次就回到放歌词之前；
   own 为真时歌词是刚照着听的改出来的，不用再和听到的比 */
async function autoAlign(only, some, join, own) {
  flush();
  const me = ++runNo;
  let found = null;
  if (S.loose && !only) {
    beginRun();
    try {
      found = await findPart(me);
    } catch (e) {
      if (me === runNo) failed(e);
    }
    if (!found) return endRun(me);
    some = null;
  }
  const L = S.lines,
    b0 = buf,
    free = i => (some ? some.has(i) : only ? i >= only[0] && i <= only[1] : !L[i].fix),
    spans = [];
  for (let i = 0; i < L.length; i++)
    if (free(i)) {
      let j = i;
      while (j + 1 < L.length && free(j + 1)) j++;
      spans.push(spanOf(L, i, j));
      i = j;
    }
  if (!spans.length) {
    say('所有句子都标成已确认了，没有需要重新对齐的。');
    return;
  }
  if (!only && !some && L.some(x => x.t != null)) keepPast('重新对时间之前');
  beginRun();
  let mute = false;
  try {
    const r = await listen(spanJobs(L, spans), { near: !!only, alive: () => me === runNo, on: telling(me) });
    if (me !== runNo || L !== S.lines || b0 !== buf) return;
    if (!r || r.every(x => !x)) throw Error('empty');
    spans.forEach((q, k) => r[k] && writeBack(L, q.i, q.j, r[k], q.a, q.b));
    if (!only && !own) {
      const W = await heardWords();
      if (me !== runNo || L !== S.lines || b0 !== buf) return;
      if (W) compareSung(W);
      mute = !!W && noVoice(W);
    }
    if (!only && !some) S.est = false;
    if (!only && !some && new Set(L.map(l => l.sec)).size < 2) splitSections(L);
    setWorking(false);
    if (only) settle(false, only[0], only[1]);
    else settle(false);
    refresh();
    commit(!!join);
    bus.emit('aligned', { only, some, found, mute, n: L.length, bad: L.filter(l => l.weak).length, kept: L.filter(l => l.fix).length });
  } catch (e) {
    if (me === runNo) failed(e, only);
  } finally {
    endRun(me);
  }
}
/* 你给出大概位置，它去听每个词具体在哪。
   hint：每个词的大概时间；sg：允许偏离多少秒；pins：你单独定过的词，不动；keep：头尾是人放好的，只挪中间的词 */
async function relisten(i, { hint, sg, a, b, end = null, quiet = true, near: near_ = false, shifts = [0], keep = false } = {}) {
  const L = S.lines[i],
    s = show.find(q => q.i === i);
  if (!L || !s || !known(L.text) || S.demo || working) return false;
  const me = runNo,
    W0 = JSON.stringify([L.text, L.wt]),
    pin = L.pin || {};
  try {
    /* 按键总会比歌声慢一点或快一点，所以几种偏差都试，取听起来最吻合的 */
    const R = await listen(
        shifts.map(d => ({ words: wordsOf(L), a: Math.max(0, a), b: Math.min(dur, b), prior: hint.map(t => t + 0.03 + d), sg })),
        { already: !near_, near: near_, on: telling(me) }
      ),
      r = R && R.map((r, k) => ({ r, v: scoreOf(r) - Math.abs(shifts[k]) })).sort((x, y) => y.v - x.v)[0].r;
    job('');
    if (!r || me !== runNo || S.lines[i] !== L || JSON.stringify([L.text, L.wt]) !== W0) return false;
    if (!heardWell(r)) return false;
    /* 人把开头放得比听到的晚，听到的词会落在开头前面，这样的就用估的位置 */
    const early = t => keep && t - 0.03 < hint[0] + 0.05,
      W = apart(r.st.map((t, k) => (pin[k] ? s.W[k].t : t == null || early(t) ? hint[k] : t - 0.03)));
    if (keep) fitIn(W, hint[0], end == null ? null : end - 0.1);
    makeRoom(i, W[0], W[W.length - 1]);
    place(shot(i), W, end);
    L.heard = true;
    after(true);
    return true;
  } catch (e) {
    job('');
    if (!quiet) failed(e, true);
    else console.warn(e);
    return false;
  }
}
/* 你亲自点过的句子最可信：占着它位置的句子，只要没确认过，就往两边让 */
function makeRoom(i, a, z) {
  const n = show.findIndex(q => q.i === i),
    put = (x, W) => {
      const L = S.lines[x.i];
      L.t = W[0] - S.off;
      L.wt = W.map(w => w - S.off);
      L.e = null;
    };
  let lim = z + 0.1;
  for (let j = n + 1; j < show.length; j++) {
    const x = show[j],
      W = x.W.map(w => w.t),
      m = W.length,
      l = W[m - 1];
    if (W[0] >= lim || S.lines[x.i].fix) break;
    const N =
      m > 1 && l - lim >= 0.12 * (m - 1) ? W.map(w => lim + ((w - W[0]) * (l - lim)) / (l - W[0])) : W.map((_, k) => lim + k * 0.12);
    put(x, N);
    lim = N[m - 1] + 0.12;
  }
  lim = a - 0.1;
  for (let j = n - 1; j >= 0; j--) {
    const x = show[j],
      W = x.W.map(w => w.t),
      m = W.length,
      l = W[m - 1];
    if (l <= lim || S.lines[x.i].fix) break;
    const N =
      m > 1 && lim - W[0] >= 0.12 * (m - 1)
        ? W.map(w => W[0] + ((w - W[0]) * (lim - W[0])) / (l - W[0]))
        : W.map((_, k) => Math.max(0, lim - (m - 1 - k) * 0.12));
    put(x, N);
    lim = N[0] - 0.1;
  }
  build();
}
/* 改好一句之后，紧挨着的几句没把握的，在新的范围里自动再听一遍 */
async function followWeak(i) {
  const L = S.lines,
    me = runNo,
    free = k => L[k] && L[k].weak && !L[k].fix,
    spans = [];
  let a = i,
    z = i;
  while (free(a - 1)) a--;
  while (free(z + 1)) z++;
  for (const [f, t] of [
    [a, i - 1],
    [i + 1, z]
  ])
    if (f <= t) spans.push(spanOf(L, f, t));
  if (!spans.length) return 0;
  const was = JSON.stringify(L),
    r = await listen(spanJobs(L, spans), { already: true }).catch(() => null);
  if (!r || me !== runNo || L !== S.lines || JSON.stringify(L) !== was) return 0;
  let n = 0;
  spans.forEach((q, k) => {
    if (r[k]) {
      writeBack(L, q.i, q.j, r[k], q.a, q.b);
      settle(false, q.i, q.j);
      n += q.j - q.i + 1;
    }
  });
  after(true);
  return n;
}
/* 拖完之后：头尾按你放的位置，中间的词重新听。没听过这首歌的，保持按比例伸缩 */
async function settleDrag(i, kind, moved) {
  const s = show.find(q => q.i === i),
    L = S.lines[i];
  if (!s || s.W.length < 2) return false;
  if (kind === 'move' && Math.abs(moved) < 0.25) return false;
  const W = s.W.map(w => w.t),
    z = W[W.length - 1],
    hint =
      kind === 'move'
        ? W
        : (() => {
            const n = s.W.map(w => syl(w.w)),
              T = n.reduce((a, b) => a + b, 0),
              e = kind === 'r' ? s.end - 0.15 : Math.max(z + 0.3, Math.min(s.end, z + 0.8));
            let c = 0;
            return n.map((v, k) => {
              const t = W[0] + ((e - W[0]) * c) / T;
              c += v;
              return (t + W[k]) / 2;
            });
          })();
  hint[0] = W[0];
  return relisten(i, {
    hint,
    sg: kind === 'move' ? 0.35 : 0.4,
    a: W[0] - 0.12,
    b: Math.max(z + 0.4, s.end),
    end: L.e == null ? null : s.end,
    keep: true
  });
}
