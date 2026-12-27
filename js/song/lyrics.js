/* 歌词：读取 LRC / SRT / 纯文本，整理中英对照，算出每个词出现的时间 */
const cj = '\\u3040-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7af';
const TOK = new RegExp(`[${cj}][，。！？、：；”』」）]*|[^\\s${cj}]+`, 'g');
/* 中文一个字一个字地唱，但换行不能把词拆开：gl 表示这个字和前一个字是同一个词 */
const SEG = window.Intl && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null,
  segMemo = new Map();
function cutsOf(s) {
  let c = segMemo.get(s);
  if (!c) {
    c = new Set();
    if (SEG) for (const q of SEG.segment(s)) c.add(q.index);
    if (segMemo.size > 900) segMemo.clear();
    segMemo.set(s, c);
  }
  return c;
}
function toks(s) {
  const r = [],
    c = SEG && isC(s) ? cutsOf(s) : null;
  let m;
  TOK.lastIndex = 0;
  while ((m = TOK.exec(s))) {
    const o = { w: m[0], at: m.index, sp: m.index > 0 && /\s/.test(s[m.index - 1]) };
    if (c && m.index && !o.sp && isC(m[0]) && !c.has(m.index)) o.gl = 1;
    r.push(o);
  }
  return r;
}
const sec = m => m.split(':').reduce((a, b) => a * 60 + parseFloat(b.replace(',', '.')), 0);
const CREDIT =
  /^(作?词|作?曲|编曲|制作人?|监制|录音|混音|母带|和声|吉他|贝斯|鼓|键盘|弦乐|出品|发行|翻译|原唱|歌手|演唱|专辑|版权|OP|SP|ISRC|(lyrics|composed|written|produced|arranged|mixed|mastered|recorded|engineered|vocals?|guitars?|drums?|bass|keyboards?|programmed|programming|producers?|publish\w*)( |\b))[^:：]{0,24}([:：]|\bby\b)/i;
/* “[Chorus]”“副歌：”这种行写的是哪一段，不是要唱的。放在括号里、后面带冒号的，认得宽一点；
   光秃秃一个词的只认最常见的几个，免得把真的歌词当成标记 */
const PART_ = '(?:预|前|后|大|小|最后)?副歌|主歌|导歌|桥段|前奏|间奏|尾奏|intro|verse|(?:pre|post|final|last)?[- ]?chorus|bridge|outro',
  PART_IN =
    PART_ +
    '|过渡|过门|念白|独白|旁白|伴奏|纯音乐|尾声|和声|重复|说唱|hook|refrain|interlude|instrumental|break|breakdown|build|drop|solo|rap|spoken|music|repeat|end|fade',
  TIMES = '\\s*(?:\\d{1,2}|[一二三四五六]|[a-d])?\\s*(?:[x×*]\\s*\\d+|\\d+\\s*[x×遍次])?\\s*',
  LABEL = [
    new RegExp(`^(?:${PART_})${TIMES}$`, 'i'),
    new RegExp(`^(?:第?[一二三四五六\\d]+段?)?(?:${PART_IN})${TIMES}[:：]$`, 'i'),
    new RegExp(`^[(（]\\s*(?:(?:${PART_IN})${TIMES}|${TIMES}|男声?|女声?|合唱?|齐唱?)[)）][:：]?$`, 'i'),
    /^[[【][^\]】]*[\]】][:：]?$/
  ],
  isLabel = s => LABEL.some(r => r.test(s)),
  isHook = s => /副歌|chorus|hook|refrain/i.test(s) && !/[预前后]副歌|(pre|post)[- ]?chorus/i.test(s),
  /* “副歌：你说明天会很晴朗”，标记和歌词写在一行 */
  LEAD = new RegExp(`^[[【(（]?\\s*((?:${PART_})\\s*(?:\\d{1,2}|[一二三四五六]|[a-d])?)\\s*[\\]】)）]?\\s*[:：]\\s*(?=\\S)`, 'i');
/* 把标记从歌词里拿掉，并在那里分段。标了副歌的照着标的来，不再去猜；后面又唱了同一段、没有标的，也算 */
function takeLabels(L) {
  const R = [];
  let add = 0,
    hook = null,
    fresh_ = false /* 标记下面还没有歌词 */,
    was = 0,
    any = false;
  for (const x of L) {
    const all = isLabel(x.text),
      m = !all && x.text.match(LEAD);
    if (all || m) {
      any = true;
      hook = isHook(all ? x.text : m[1]);
      fresh_ = true;
      if (R.length && lastOf(R).x.sec === x.sec + add) add++;
      if (all) continue;
      x.text = x.text.slice(m[0].length);
      x.wt = null;
    } else if (x.sec !== was && !fresh_) hook = null;
    was = x.sec;
    fresh_ = false;
    R.push({ x, hook });
    x.sec += add;
  }
  if (!any) return L;
  const K = new Set(R.filter(r => r.hook).map(r => keyOf(r.x.text)));
  if (K.size) for (const { x, hook } of R) x.cho = !!(hook ?? K.has(keyOf(x.text)));
  /* 段的编号接着排，不留空 */
  const N = [...new Set(R.map(r => r.x.sec))];
  return R.map(({ x }) => Object.assign(x, { sec: N.indexOf(x.sec) }));
}
/* 竖着写不带标点 */
const hasWord = s => /[\p{L}\p{N}]/u.test(s);
const noPunct = s => s.replace(/[^\p{L}\p{N}]/gu, '') || s;
const cjn = s => (s.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) || []).length,
  lat = s => (s.match(/[a-z]/gi) || []).length;
/* 英文句后面跟的中文，是译文还是也要唱的？几乎每句英文后面都有一句中文，而且中文句不比英文句多多少，才当成译文。
   一句英文一句中文轮着唱的歌，光看字分不出来，所以人可以自己说：how 是 'sung' 就都算唱的，是 'tr' 就都算译文 */
const isEn = x => x && lat(x.text) > 3 && !cjn(x.text),
  isZh = x => x && cjn(x.text) && lat(x.text) <= cjn(x.text);
function tidy(L, how) {
  const en = isEn,
    zh = isZh,
    E = L.filter(en).length,
    Z = L.filter(zh).length,
    pair = L.filter((x, i) => en(x) && zh(L[i + 1])).length,
    twin = L.filter((x, i) => en(x) && zh(L[i + 1]) && x.t != null && Math.abs(L[i + 1].t - x.t) < 0.05).length,
    has = how ? how === 'tr' : E > 0 && ((pair >= E * 0.75 && Z <= E * 1.25 + 3) || twin >= E * 0.5),
    R = [];
  L.forEach((x, i) => {
    if (CREDIT.test(x.text) || /未经.*(许可|授权)|翻唱.*翻录|^纯音乐/.test(x.text)) return;
    const p = R[R.length - 1];
    if (has && p && !p.tr && cjn(x.text) && lat(x.text) <= cjn(x.text) && !cjn(p.text) && (x.t == null || x.t - p.t < 0.05)) {
      p.tr = x.text;
      return;
    }
    if (i === 0 && /^.{1,60}\s[-–—]\s.{1,60}$/.test(x.text)) {
      const [a, b] = x.text.split(/\s[-–—]\s/);
      const n = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      if (!S.ttl || n(S.ttl).includes(n(a)) || n(S.ttl).includes(n(b)) || (L[1] && CREDIT.test(L[1].text))) {
        head = x.text;
        return;
      }
    }
    /* 第一行是歌名，下面跟着作词作曲 */
    if (i === 0 && L[1] && CREDIT.test(L[1].text) && x.text.length < 40) {
      head = x.text;
      return;
    }
    R.push(x);
  });
  return R;
}
let head = '';
/* 歌词里写了“男：”“女：”“合：”的，自动记成对唱，并去掉这几个字 */
const WHO = [
  /^[（(【[]?\s*(男声?|Male|Boy)\s*[）)】\]]?\s*[:：]\s*/i,
  /^[（(【[]?\s*(女声?|Female|Girl)\s*[）)】\]]?\s*[:：]\s*/i,
  /^[（(【[]?\s*(合唱?|齐|All|Both)\s*[）)】\]]?\s*[:：]\s*/i
];
function singers(L) {
  let now_ = null;
  const R = [];
  for (const x of L) {
    for (let i = 0; i < 3; i++)
      if (WHO[i].test(x.text)) {
        now_ = i;
        x.text = x.text.replace(WHO[i], '');
      }
    if (!x.text.trim()) continue;
    if (now_ != null) x.who = now_;
    x.tr = WHO.reduce((s, r) => s.replace(r, ''), x.tr || '');
    R.push(x);
  }
  return R;
}
const parse = (t, how = S.zhAs) => {
  head = '';
  let L = takeLabels(parse0(t.replace(/\\n/g, '\n').replace(/\\(['"’])/g, '$1'), how));
  /* 说好中文也是唱的：已经当成译文的也拆出来，单独成一句。它没有自己的时间，等着听 */
  if (how === 'sung')
    L = L.flatMap(x =>
      isEn(x) && x.tr && isZh({ text: x.tr })
        ? [
            { ...x, tr: '' },
            { text: x.tr, tr: '', t: null, sec: x.sec }
          ]
        : [x]
    );
  return singers(tidy(L, how === 'translation' || how === 'body' ? '' : how));
};
/* 这份歌词里，中文行算译文还是算唱的，值不值得问一句。值得就返回现在当成了哪样，不值得返回空 */
function zhAsNow(t, how = S.zhAs) {
  const L = parse(t, 'sung'),
    n = L.filter((x, i) => isEn(x) && isZh(L[i + 1])).length;
  if (n < 2 || n < L.filter(isEn).length * 0.4) return '';
  return how || (parse(t, '').length < L.length ? 'tr' : 'sung');
}
function parse0(txt, how = '') {
  txt = txt.replace(/\r/g, '').replace(/^\ufeff/, '');
  const L = [];
  const split = s => {
    const [a, ...b] = s.split(/\s*[|｜]\s*/);
    return { text: a.trim(), tr: b.join(' ').trim() };
  };
  if (/-->/.test(txt)) {
    let sc = 0,
      pe = 0;
    for (const b of txt.split(/\n\s*\n/)) {
      const q = b.split('\n'),
        i = q.findIndex(x => x.includes('-->'));
      if (i < 0) {
        /* 一条字幕中间空了一行，后半截没有时间，接回上一条 */
        const p = lastOf(L),
          more = q.map(x => x.trim()).filter(x => x && !/^\d+$/.test(x) && !/^(WEBVTT|NOTE|STYLE)/.test(x));
        if (p && more.length) p.tr = [p.tr, ...more].filter(Boolean).join(' ');
        continue;
      }
      const [a, e] = q[i].split('-->').map(x => sec(x.trim().split(/\s/)[0])),
        body = q
          .slice(i + 1)
          .map(x => x.replace(/<[^>]*>/g, '').trim())
          .filter(Boolean);
      if (!body.length) continue;
      const o = split(body[0]);
      /* 同一条字幕常把正文折成两行。用现有的 br 保留换行，所有正文都参加逐字计时。 */
      if (body.length > 1) {
        const rest = body.slice(1).join(' ');
        if (o.tr || how === 'translation' || (how !== 'body' && body.length === 2 && !!cjn(o.text) !== !!cjn(rest) && lat(cjn(rest) ? o.text : rest)))
          o.tr = [o.tr, rest].filter(Boolean).join(' ');
        else Object.assign(o, takeBreaks(body.join('\n')));
      }
      if (a - pe > 5 && L.length) sc++;
      pe = e;
      /* 字幕自己写了几秒结束，就照着来 */
      L.push({ ...o, t: a, e: e > a ? e : null, sec: sc });
    }
    return L;
  }
  if (/\[\d+:\d+/.test(txt)) {
    let of = 0;
    const m = txt.match(/\[offset:\s*([-+]?\d+)/i);
    if (m) of = -m[1] / 1000;
    const R = [],
      top = [];
    let at = null;
    for (const q of txt.split('\n')) {
      /* 行首可以有好几个时间，表示这句要重复唱；字中间的时间是下一个词的，写成 [ ] 或 < > 都有 */
      const lead = q.match(/^\s*(?:\[[^\]]*\]\s*)*/)[0],
        T_ = s => sec(s.replace(/^(\d+:\d+):/, '$1.')),
        ts = [...lead.matchAll(/\[(\d+:\d+(?:[.:]\d+)?)\]/g)].map(x => T_(x[1]));
      if (!ts.length) {
        /* 有的行忘了写时间：不丢掉，记在前一句后面，等着补时间。[ar:歌手] 这类说明不算 */
        const s = q.trim();
        if (s) (at ? at.after : top).push(s);
        continue;
      }
      /* 标记也写了时间的，时间不要 */
      if (isLabel(q.slice(lead.length).trim())) {
        (at ? at.after : top).push(q.slice(lead.length).trim());
        continue;
      }
      let raw = q
        .slice(lead.length)
        .replace(/\[(\d+:\d+(?:[.:]\d+)?)\]/g, (_, s) => `<${s.replace(/^(\d+:\d+):/, '$1.')}>`)
        .replace(/\[[^\]]*\]/g, '')
        .trim();
      const wt = [];
      /* 第一个词前面常常不写时间，它就是这一行开始的时间 */
      if (/<\d+:\d+/.test(raw) && !/^<\d+:\d+/.test(raw)) raw = `<${stamp(ts[0])}>` + raw;
      let clean = raw;
      if (/<\d+:\d+/.test(raw)) {
        clean = '';
        for (const p of raw.matchAll(/<(\d+:\d+(?:\.\d+)?)>([^<]*)/g)) {
          const n = toks(p[2]).length;
          for (let i = 0; i < n; i++) wt.push(i ? null : sec(p[1]));
          clean += p[2];
        }
        clean = clean.trim();
      }
      for (const t of ts)
        R.push({
          after: [],
          t: Math.max(0, t + of),
          ...split(clean),
          wt: wt.length ? wt.map(x => (x == null ? null : x + of + (t - ts[0]))) : null
        });
      at = R[R.length - ts.length];
    }
    R.sort((a, b) => a.t - b.t);
    let sc = 0;
    const loose = (A, sec) => {
      for (const s of A) {
        const p = lastOf(L);
        /* 上一句是外文、这一行是中文（或者反过来），多半是译文 */
        if (isLabel(s)) L.push({ text: s, tr: '', t: null, sec });
        else if (p && p.t != null && !p.tr && !!cjn(p.text) !== !!cjn(s) && (cjn(s) || lat(s) > 3)) p.tr = s;
        else L.push({ ...split(s), t: null, sec });
      }
    };
    loose(top, 0);
    for (const r of R) {
      const p = L.findLast(x => x.t != null),
        { after, ...x } = r;
      if (!r.text) {
        if (p) {
          /* 空的一行表示上一句到这里结束 */
          p.e = r.t > p.t ? r.t : null;
          sc = p.sec + 1;
        }
        loose(after, sc);
        continue;
      }
      /* 同一个时间的几行是同一句：原文、注音、译文，一行都不丢。作词作曲那几行常常都写成 0 秒，不算 */
      if (p && Math.abs(p.t - r.t) < 0.02 && !CREDIT.test(p.text) && !CREDIT.test(r.text)) {
        for (const s of [r.text, r.tr]) if (s && s !== p.text && !(p.tr || '').split(' / ').includes(s)) p.tr = p.tr ? p.tr + ' / ' + s : s;
        loose(after, sc);
        continue;
      }
      if (p && r.t - p.t > 9 && sc === p.sec) sc++;
      L.push({ ...x, sec: sc });
      loose(after, sc);
    }
    return L;
  }
  let sc = 0,
    gap = false;
  for (const q of txt.split('\n')) {
    const s = q.trim();
    if (!s) {
      gap = true;
      continue;
    }
    if (gap && L.length) sc++;
    gap = false;
    L.push({ ...split(s), t: null, sec: sc });
  }
  return L;
}
const syl = w =>
  /^[\u3040-\u9fff\uac00-\ud7af]/.test(w)
    ? 1
    : Math.max(
        1,
        (
          w
            .toLowerCase()
            .replace(/e\b/, '')
            .match(/[aeiouy]+/g) || []
        ).length
      );
function near(a, t, r) {
  if (!a.length) return t;
  let lo = 0,
    hi = a.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    a[m] < t ? (lo = m + 1) : (hi = m);
  }
  let b = t,
    d = r;
  for (const i of [lo - 1, lo])
    if (a[i] != null && Math.abs(a[i] - t) <= d) {
      d = Math.abs(a[i] - t);
      b = a[i];
    }
  return b;
}
/* 约定：对齐完成后，每一句都存着自己每个词的准确时间，互不推算。
   build() 只照着画，不改任何时间；settle() 把推算和吸附的结果写死，只在对齐、导入、打点之后调用一次 */
function build(snap = false, from = 0, to = 1e9) {
  const T = S.lines
    .map((x, i) => ({ x, i }))
    .filter(o => o.x.t != null)
    .sort((a, b) => a.x.t - b.x.t);
  setShow(
    T.map((o, n) => {
      const x = o.x,
        sn = (t, r) => (snap && !x.fix && o.i >= from && o.i <= to ? near(onsets, t, r) : t),
        t = Math.max(0, sn(x.t + S.off, 0.1)),
        nx = T[n + 1] ? T[n + 1].x.t + S.off : dur;
      const W = toks(x.text),
        sum = W.reduce((a, w) => a + syl(w.w), 0),
        lim = Math.max(0.3, Math.min(nx, x.e != null ? x.e + S.off : x.end != null ? x.end + S.off : 1e9) - t);
      const len = Math.min(lim * 0.86, sum * 0.3 + 0.2);
      let c = 0,
        p = t - 0.1;
      W.forEach((w, k) => {
        let q = t + (len * c) / Math.max(1, sum);
        c += syl(w.w);
        const h = x.wt && x.wt[k] != null;
        if (h) q = x.wt[k] + S.off;
        w.t = k ? Math.max(p + 0.07, sn(q, h ? 0.06 : 0.09)) : t;
        if (k && x.br && x.br[k]) w.br = 1;
        p = w.t;
      });
      const end =
        x.e != null ? Math.min(nx, Math.max(p + 0.1, x.e + S.off)) : Math.min(nx, Math.max(p + 2.6, x.end != null ? x.end + S.off : 0));
      return { t, end, W, tr: S.trOn === false ? '' : x.tr, sec: x.sec, i: o.i, n };
    })
  );
  bus.emit('built');
}
function settle(snap, from = 0, to = 1e9) {
  build(snap, from, to);
  /* 前一句的尾词不能压到后一句的开头：压到了就把尾词稍微往前收 */
  for (let n = 0; n < show.length - 1; n++) {
    const s = show[n],
      nx = show[n + 1].t;
    if (s.i < from || s.i > to) continue;
    for (let k = s.W.length - 1, m = nx - 0.12; k > 0; k--, m -= 0.07) {
      if (s.W[k].t <= m) break;
      s.W[k].t = Math.max(s.t + 0.02 * k, m);
    }
  }
  for (const s of show) {
    const L = S.lines[s.i];
    if ((s.i < from || s.i > to) && L.wt && L.wt.length === s.W.length) continue;
    L.t = s.t - S.off;
    L.wt = s.W.map(w => w.t - S.off);
  }
  S.baked = true;
  bus.emit('settled');
  build();
}
/* 改文字后，重点词、换行跟着原来的词走 */
function moveEm(oldT, em, newT) {
  if (!em) return em;
  const r = {};
  let p = 0;
  Object.keys(em)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach(k => {
      const w = oldT[k] && keyOf(oldT[k].w);
      let j = newT.findIndex((t, i) => i >= p && keyOf(t.w) === w);
      if (j < 0 && newT.length === oldT.length) j = k;
      if (j >= 0) {
        r[j] = em[k];
        p = j + 1;
      }
    });
  return r;
}
/* 两列东西对照着看：B 里每一个是 A 里的第几个，新加的是 -1。前后顺序不乱，对上的尽量多 */
function matchUp(A, B) {
  const n = A.length,
    m = B.length,
    M = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)),
    P = Array(m).fill(-1);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) M[i][j] = A[i] === B[j] ? M[i + 1][j + 1] + 1 : Math.max(M[i + 1][j], M[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;)
    if (A[i] === B[j]) P[j++] = i++;
    else M[i + 1][j] >= M[i][j + 1] ? i++ : j++;
  return P;
}
/* 改文字时保住时间：没改的词原样不动，新加的词插在前后两个词中间 */
function retime(oldT, oldW, newT, cap) {
  const n = oldT.length,
    m = newT.length,
    key = w => keyOf(w.w),
    r = matchUp(oldT.map(key), newT.map(key)).map(i => (i < 0 ? null : oldW[i]));
  if (n === m)
    for (let k = 0; k < m; k++)
      if (r[k] == null && (!k || r[k - 1] == null || oldW[k] > r[k - 1]) && (r.slice(k + 1).find(t => t != null) ?? 1e9) > oldW[k])
        r[k] = oldW[k];
  if (r[0] == null) r[0] = oldW[0];
  for (let k = 1; k < m; k++) {
    if (r[k] != null && r[k] > r[k - 1]) continue;
    let e = k + 1;
    while (e < m && (r[e] == null || r[e] <= r[k - 1])) e++;
    const a = r[k - 1],
      b = e < m ? r[e] : Math.max(a + 0.08 * (e - k), Math.min(cap, Math.max(oldW[n - 1] + 0.3, a + 0.28 * (e - k))));
    for (let q = k; q < e; q++) r[q] = a + ((b - a) * (q - k + 1)) / (e - k + (e < m ? 1 : 0));
    k = e - 1;
  }
  return r;
}

/* lyrics and title that the song file itself carries (ID3, FLAC, MP4) */
function tags(ab) {
  const d = new DataView(ab),
    u = new Uint8Array(ab),
    o = {},
    str = (a, b) => String.fromCharCode(...u.subarray(a, b)),
    utf = x => new TextDecoder().decode(x);
  /* 文件里带的图：正面封面优先，没有就用第一张。k 是第几类，3 是正面封面 */
  let art = null;
  const pic_ = (k, a, b) => {
    if (b - a > 100 && b <= u.length && (!art || (k === 3 && art.k !== 3))) art = { k, a, b };
  };
  try {
    if (str(0, 3) === 'ID3') {
      const v = u[3],
        ss = p => (u[p] << 21) | (u[p + 1] << 14) | (u[p + 2] << 7) | u[p + 3],
        end = Math.min(u.length, 10 + ss(6));
      let p = 10;
      const dec = (e, x) =>
        e === 0
          ? (() => {
              try {
                return new TextDecoder('utf-8', { fatal: true }).decode(x);
              } catch (_) {
                try {
                  return new TextDecoder('gb18030', { fatal: true }).decode(x);
                } catch (_) {
                  return new TextDecoder('latin1').decode(x);
                }
              }
            })()
          : e === 3
            ? utf(x)
            : new TextDecoder(e === 2 || (x[0] === 0xfe && x[1] === 0xff) ? 'utf-16be' : 'utf-16le').decode(x);
      const cut = (e, a, b) => {
        if (e === 1 || e === 2) {
          for (let q = a; q < b - 1; q += 2) if (!u[q] && !u[q + 1]) return q + 2;
        } else for (let q = a; q < b; q++) if (!u[q]) return q + 1;
        return a;
      };
      while (p + 10 < end) {
        const h = v === 2 ? 6 : 10,
          id = str(p, p + (v === 2 ? 3 : 4)),
          z = v === 2 ? (u[p + 3] << 16) | (u[p + 4] << 8) | u[p + 5] : v === 4 ? ss(p + 4) : d.getUint32(p + 4);
        if (!/^[A-Z0-9]{3,4}$/.test(id) || z <= 0) break;
        const a = p + h,
          b = Math.min(end, a + z),
          e = u[a];
        if (/^(TIT2|TT2)$/.test(id)) o.title = dec(e, u.subarray(a + 1, b));
        if (/^(TPE1|TP1)$/.test(id)) o.artist = dec(e, u.subarray(a + 1, b));
        if (/^(USLT|ULT)$/.test(id)) o.lyrics = dec(e, u.subarray(cut(e, a + 4, b), b));
        if (id === 'APIC') {
          const q = cut(0, a + 1, b);
          pic_(u[q], cut(e, q + 1, b), b);
        }
        if (id === 'PIC') pic_(u[a + 4], cut(e, a + 5, b), b);
        if (id === 'SYLT' && u[a + 4] === 2) {
          let q = cut(e, a + 6, b),
            L = [];
          while (q < b - 4) {
            const c = cut(e, q, b);
            if (c === q) break;
            L.push([d.getUint32(c) / 1000, dec(e, u.subarray(q, c))]);
            q = c + 4;
          }
          let t = '';
          for (const [a_, x] of L) {
            const w = x.replace(/\0|\ufeff/g, '');
            t += (!t || /^\n/.test(w) ? '\n[' + stamp(a_) + ']' : '') + '<' + stamp(a_) + '>' + w.replace(/\n/g, '');
          }
          if (L.length > 3) o.lyrics = t;
        }
        p = b;
      }
    } else if (str(0, 4) === 'fLaC') {
      let p = 4,
        last = 0;
      while (!last && p + 4 < u.length) {
        last = u[p] >> 7;
        const t = u[p] & 127,
          z = (u[p + 1] << 16) | (u[p + 2] << 8) | u[p + 3];
        p += 4;
        if (t === 4) {
          let q = p + 4 + d.getUint32(p, true);
          for (let n = d.getUint32(q, true), i = ((q += 4), 0); i < n; i++) {
            const l = d.getUint32(q, true),
              x = utf(u.subarray(q + 4, q + 4 + l)),
              k = x.indexOf('='),
              K = x.slice(0, k).toUpperCase(),
              V = x.slice(k + 1);
            q += 4 + l;
            if (K === 'TITLE') o.title = V;
            if (K === 'ARTIST') o.artist = V;
            if (/^(LYRICS|UNSYNCEDLYRICS|SYNCEDLYRICS)$/.test(K)) o.lyrics = V;
          }
        }
        if (t === 6) {
          let q = p + 4;
          q += 4 + d.getUint32(q);
          q += 4 + d.getUint32(q) + 16;
          pic_(d.getUint32(p), q + 4, q + 4 + d.getUint32(q));
        }
        p += z;
      }
    } else if (str(4, 8) === 'ftyp') {
      const walk = (a, b) => {
        while (a + 8 <= b) {
          const z = d.getUint32(a) || b - a,
            k = str(a + 4, a + 8);
          if (z < 8) break;
          if (/^(moov|udta|ilst)$/.test(k)) walk(a + 8, Math.min(b, a + z));
          else if (k === 'meta') walk(a + 12, Math.min(b, a + z));
          else if (k === 'covr') pic_(3, a + 24, a + 8 + d.getUint32(a + 8));
          else if (/^\xa9(lyr|nam|ART)$/.test(k)) {
            const V = utf(u.subarray(a + 24, a + z));
            o[{ lyr: 'lyrics', nam: 'title', ART: 'artist' }[k.slice(1)]] = V;
          }
          a += z;
        }
      };
      walk(0, u.length);
    }
  } catch (e) {}
  for (const k in o) o[k] = o[k].replace(/\0|\ufeff/g, '').trim();
  if (art) o.pic = u.slice(art.a, art.b);
  return o;
}
async function readText(f) {
  const b = await f.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b);
  } catch (_) {
    return new TextDecoder('gb18030').decode(b);
  }
}
