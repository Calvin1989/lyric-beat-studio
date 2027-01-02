/* 歌词自带每句的时间、没有每个字的时间时：成片马上能看，同时在后台听一遍歌，把每个字对准。
   听的时候什么都能改，改过的句子不动它。取消了，或者在手机上、用着流量，就不自己听，成片页上留着“按人声对准” */
let tuning = null /* 正在听 { no 第几次, key 哪首歌, rest 正在导出，先让一让 } */,
  tuned = null /* 听好的 { key 哪首歌, L 每句的新时间, W 听到的字 }。撤销回去再过来，直接拿来用 */,
  tuneNo = 0,
  tuneSkip = 0; /* 这首歌不自己听 */
/* 手机听一首歌要好几分钟，还会发烫；用流量时不偷偷下载模型 */
async function tuneOk() {
  const c = navigator.connection;
  if (touchy.matches) return false;
  return !(c?.saveData || c?.type === 'cellular') || !(await modelMB(langsOf()).catch(() => 1));
}
/* A 是开始听时的每一句，C 是听出来的。没听清的、和歌词里写的差太远的，不用 */
const newTimes = (A, C) => A.map((a, i) => ({ text: a.text, was: a.t, t: C[i].t, wt: C[i].wt, ok: !C[i].weak && !!C[i].wt && Math.abs(C[i].t - a.t) < 1.6 }));
/* 把听好的时间写进现在的句子。人改过字、挪过时间的对不上，就留着人改的。返回写了几句 */
function tuneInto(L, N) {
  const used = new Set();
  let n = 0;
  for (const x of L) {
    if (x.heard || x.fix || x.pin) continue;
    const k = N.findIndex((q, j) => !used.has(j) && q.text === x.text && Math.abs(q.was - x.t) < 0.06);
    if (k < 0) continue;
    used.add(k);
    if (!N[k].ok) continue;
    Object.assign(x, { t: N[k].t, wt: N[k].wt.slice(), heard: true, weak: false, end: null });
    n++;
  }
  return n;
}
function tuneApply() {
  const n = tuneInto(S.lines, tuned.L);
  S.est = S.tune = false;
  compareSung(tuned.W);
  settle(false);
  bus.emit('edited');
  return n;
}
async function tuneGo() {
  if (tuning || !S.tune || !S.est || !buf || S.demo || working || page !== 'edit' || tuneSkip === songKey || S.lines.some(x => x.t == null) || !canHear()) return;
  const no = ++tuneNo,
    key = songKey,
    on = () => no === tuneNo && key === songKey;
  tuning = { no, key };
  let again = false;
  try {
    if (!(await tuneOk())) {
      tuneSkip = key;
      return;
    }
    if (!on()) return;
    refreshState();
    const A = S.lines.map(x => ({ text: x.text, t: x.t })),
      C = A.map(x => ({ ...x })),
      /* 每句的开头大概在哪儿，歌词里写了；差一秒多都算正常 */
      prior = A.flatMap(x => wordsOf(x).map((_, k) => (k ? null : x.t + S.off))),
      r = await listen([{ words: A.flatMap(wordsOf), a: 0, b: dur, prior, sg: 1.2 }], {
        alive: on,
        on: v => on() && job('正在后台听歌，把每个字对准', 0.3 + 0.7 * v)
      });
    if (!on()) return;
    const W = (await heardWords()) || [];
    if (!on()) return;
    if (r?.[0]) writeBack(C, 0, C.length - 1, r[0], 0, dur);
    /* 正在导出、打点、拖东西的时候不动它 */
    while (on() && (busy || tap || held || working)) await new Promise(z => setTimeout(z, 300));
    if (!on() || !S.tune) return;
    if (!r?.[0] || noVoice(W)) {
      S.est = S.tune = false;
      commit(true);
      bus.emit('edited');
      say('几乎没听到人声，每个字的时间还是按长短估的。');
      return;
    }
    tuned = { key, L: newTimes(A, C), W };
    melt();
    const n = tuneApply();
    commit(true);
    /* 听的时候改过字的几句，单独再对一下。歌刚听过，不用等 */
    const own = S.lines.flatMap((x, i) => (x.heard || x.fix || x.pin || A.some(a => a.text === x.text) ? [] : [i]));
    if (own.length) autoAlign(null, new Set(own), true);
    else say(n ? `对准了，${n} 句的每个字都跟着人声走。` : '听完了，每个字的时间还是按长短估的。');
  } catch (e) {
    if (!on()) return;
    /* 中途人单独重听了一句，把它挤掉了：过一会儿再来 */
    if (e.message === 'stopped') again = true;
    else {
      console.warn(e);
      tuneSkip = key;
    }
  } finally {
    if (no === tuneNo) {
      tuning = null;
      job('');
      refreshState();
      if (again) setTimeout(tuneGo, 4000);
    }
  }
}
/* 点了“取消”：这首歌以后都不自己听 */
function tuneStop() {
  tuneNo++;
  tuning = null;
  if (S.tune) {
    S.tune = false;
    persist();
  }
}
bus.on('step state', () => {
  /* 导出的时候先停一停，把电脑让给它 */
  if (tuning && hearing && !!tuning.rest !== busy) {
    tuning.rest = hearing.held = busy;
    tell(busy ? 'hold' : 'go');
  }
  /* 换了歌，或者人自己点了对准 */
  if (tuning && (tuning.key !== songKey || working)) {
    tuneNo++;
    tuning = null;
  }
  tuneGo();
});
/* 撤销到对准以前，时间还用对准的 */
bus.on('history', () => S.tune && tuned?.key === songKey && tuneApply());
