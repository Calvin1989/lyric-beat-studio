/* 放歌、放歌词、清空、示例。只管数据；页面怎么显示由 ui 层决定 */
let bufNo = 0,
  whole = null; /* 完整的一首歌。只做一段时，buf 里是剪出来的那一段 */
/* 从歌里剪一段出来 */
function snip(b, { a, b: z }) {
  const R = b.sampleRate,
    i = Math.round(a * R),
    n = Math.max(1, Math.min(b.length, Math.round(z * R)) - i),
    o = AC().createBuffer(b.numberOfChannels, n, R);
  for (let c = 0; c < b.numberOfChannels; c++) o.copyToChannel(b.getChannelData(c).subarray(i, i + n), c);
  return o;
}
async function useBuffer(b) {
  const me = ++bufNo;
  forgetHeard();
  whole = b;
  if (S.seg && (S.seg.a > b.duration - 1 || S.seg.b - S.seg.a < 1)) S.seg = null;
  if (S.seg) b = snip(b, S.seg);
  putSong(b);
  await analyse(b, () => me === bufNo);
  if (me !== bufNo) return false;
  applyBeats();
  bus.emit('song');
  return true;
}
/* 先把歌读出来。读不出来返回 null，手上的项目一点不动 */
async function readSong(f) {
  say('正在读取歌曲……', 1);
  try {
    const ab = await f.arrayBuffer(),
      tg = tags(ab);
    return { f, tg, b: await AC().decodeAudioData(ab) };
  } catch (e) {
    say('这个文件读不出来。.ncm、.mgg 这类加密格式不支持，请换成 MP3、FLAC 或 WAV。', 1);
    return null;
  }
}
/* 放上读好的歌。返回 { again 是不是接着上次的项目, lyrics 文件自带的歌词 } */
async function loadSong({ f, tg, b }) {
  cancelRun();
  bus.emit('ended');
  if (ac.state !== 'running') ac.resume();
  const again = S.file === f.name && !buf && S.lines.some(x => x.t != null),
    old = S;
  if (!again) {
    mem(WHEN, null);
    setState({
      ...blank(),
      /* 手机上多半是发竖屏 */
      ratio: !old.file && matchMedia('(max-width:640px)').matches ? 'v' : old.ratio,
      file: f.name,
      ttl: tg.title || f.name.replace(/\.[^.]+$/, ''),
      sub: tg.artist || ''
    });
    setSel(-1);
    forgetSteps();
    setPast([]);
    savePast();
  }
  keepFile('song', f);
  if (!again) await wearCover(tg.pic);
  /* 放进来的是视频：画面也留着，可以直接当背景 */
  if (!again || S.film) {
    const id = S.film || newId();
    S.film = '';
    if (isVideo(f))
      try {
        if (!MEDIA[id]) await addMedia(id, f);
        S.film = id;
      } catch (e) {}
  }
  setShow([]);
  if (!(await useBuffer(b))) return null;
  if (again && !S.baked) settle(false);
  refresh();
  commit();
  tidyMedia();
  say('');
  return { again, lyrics: tg.lyrics || '' };
}
/* 歌曲文件里带的封面，存成一张图。没有或者打不开就算了 */
async function wearCover(pic) {
  if (!pic) return false;
  const id = newId(),
    f = new File([pic], '封面');
  try {
    await addMedia(id, f);
  } catch (e) {
    return false;
  }
  if (!S.demo) keepFile(id, f);
  S.cover = id;
  return true;
}
/* 以前做的项目没存封面，要用的时候再到歌曲文件里找 */
async function findCover() {
  const n = S.file,
    f = await keptFile('song');
  if (!f || S.cover || S.file !== n) return false;
  const pic = tags(await f.arrayBuffer()).pic;
  return S.file === n && !S.cover && wearCover(pic);
}
/* 用歌曲自带的画面当背景 */
const FILM_BG = () => ({ bg: S.film, pan: 'still' });
const sameLines = (L, M) => L.length === M.length && L.every((x, i) => x.text === M[i].text && (x.tr || '') === (M[i].tr || ''));
/* 旧版会漏掉没写时间的行。贴的那份里还有、现在的句子里没有，就是当时漏掉的 */
const missedLines = () => {
  if (!S.text || !S.lines.length) return 0;
  const L = parse(S.text),
    T = L.filter(x => x.t != null);
  return T.length < L.length && sameLines(T, S.lines) ? L.length - T.length : 0;
};
/* 现在的歌词写成一整篇文字：原来贴的那份还对得上就用原来的，在别处改过就照现在的句子重新写 */
function lyricText() {
  if (S.text && (!S.lines.length || sameLines(parse(S.text), S.lines) || missedLines())) return S.text;
  return S.lines.map((x, i) => (i && x.sec !== S.lines[i - 1].sec ? '\n' : '') + x.text + (x.tr ? ' | ' + x.tr : '')).join('\n');
}
/* 放歌词并开始对。返回 'none' 没读到，'timed' 歌词自带时间，'auto' 开始自动对齐，'tap' 这种语言要自己打点；
   在原来的基础上改的：'kept' 时间都不用动，'moved' 有几句换成了歌词里的新时间，'some' 正在重新听改过的几句，'guess' 改过的几句要跟着点。
   zhAs 是双语歌词里的中文行算什么，不给就照原来的；tpl 是事先选好的模板，不给就按歌词推荐 */
let movedN = 0;
/* 在做好的句子前后，添上整首歌词里有、这里还没有的。d 是做好的句子要挪多少秒。没有可添的返回 false */
function addAround(all, inn, d) {
  const at = x => x.t + d,
    a = at(inn[0]),
    b = at(lastOf(inn)),
    /* 开头结尾那句的时间可能被人改过，差几秒的同一句不算缺 */
    has = x => inn.some(q => keyOf(q.text) === keyOf(x.text) && Math.abs(at(q) - x.t) < 3),
    P = [all.filter(x => x.t < a && !has(x)), all.filter(x => x.t > b && !has(x))];
  if (!P[0].length && !P[1].length) return false;
  S.lines = inn;
  mapTimes(t => t + d);
  const mine = S.lines,
    cho = mine.map(x => x.cho);
  let n = 0;
  S.lines = [P[0], mine, P[1]].flatMap(L => {
    const m = new Map();
    return L.map(x => {
      if (!m.has(x.sec)) m.set(x.sec, n++);
      return Object.assign(x, { sec: m.get(x.sec) });
    });
  });
  S.est = S.lines.some(x => !x.heard);
  settle(false);
  markChorus();
  if (cho.some(Boolean)) mine.forEach((x, k) => (x.cho = cho[k]));
  /* 添上的句子也穿现在这套模板 */
  const T = TEMPLATES.find(t => t.id === S.tpl),
    W = twin(S);
  if (T) {
    dressUp(W, fullSet(T));
    S.lines.forEach((x, k) => {
      if (!mine.includes(x)) for (const q of LINE_KEYS) if (W.lines[k][q] != null) x[q] = W.lines[k][q];
    });
  }
  return true;
}
/* 换成另一段，或者改回整首。歌词没动过就只挪时间，落在外面的去掉；歌词也换了，或者变长很多，就重新听。
   o.from、o.to 是没有时间的歌词从第几句到第几句。返回值比 loadLyrics 多两种：'fit' 只挪了时间，null 中途换了歌 */
async function loadPart(text, film, zhAs, tpl, cut, o = {}) {
  flush();
  cancelRun();
  stop();
  bus.emit('ended');
  const old = S.seg,
    had = S.lines,
    same = had.length > 0 && text.trim() === lyricText().trim(),
    len = c => (c ? c.b - c.a : whole.duration),
    d = (old ? old.a : 0) - (cut ? cut.a : 0);
  if (had.length) keepPast('换一段之前');
  S.seg = cut;
  if (!(await useBuffer(whole))) return null;
  const inn = had.filter(x => x.t != null && x.t + S.off + d >= -0.05 && x.t + S.off + d < dur - 0.3),
    fresh_ = !inn.length || (!same && len(cut) > len(old) * 1.5);
  setSel(-1);
  forgetSteps();
  /* 变长了，整首歌词又自带时间：做好的句子原样留着，只添上前后缺的 */
  const more = same || text.trim() === S.full.trim() ? S.full : '',
    L0 = more && inn.length ? parse(more, zhAs) : [];
  if (tooLong(L0)) splitSections(L0);
  const all = L0.some(x => x.t != null) ? partLines(L0, cut).filter(x => x.t != null) : [],
    grow = all.length > 0 && addAround(all, inn, d);
  if (!grow && !fresh_) {
    S.lines = inn;
    mapTimes(t => t + d);
  } else if (!grow && S.down != null) S.down += d;
  if (!cut) S.full = '';
  else if (!old && same) S.full = text;
  if (grow || (same && !fresh_)) {
    S.text = '';
    build();
    refresh();
    commit();
    bus.emit('words');
    return grow ? 'grow' : 'fit';
  }
  if (!had.length) commit();
  return loadLyrics(text, film, zhAs, tpl || S.tpl, { ...o, all: fresh_ });
}
/* o：from、to 见 partLines；all 为真时，对得上的句子只留样子，时间全部重新听 */
function loadLyrics(text, film, zhAs = S.zhAs, tpl = '', o = {}) {
  flush();
  S.draft = false;
  const was = lyricText(),
    own = was === S.text,
    /* 原来那份里写的时间，用来看这次改了哪几句的时间 */
    before = own ? parse(was, zhAs) : [],
    L0 = parse(text, zhAs);
  /* 分段要看整首歌词才分得准，所以先分段再挑 */
  if (S.seg && L0.some(x => x.t != null) && tooLong(L0)) splitSections(L0);
  const L = partLines(L0, S.seg, o.from, o.to);
  if (!L.length) return L0.length ? 'out' : 'none';
  if (S.lines.length && !o.all) keepPast('换歌词之前');
  /* 只做一段时，留着整首的歌词，以后想补成整首不用再找 */
  if (S.seg && L.length < L0.length) S.full = text;
  const kept_ = S.seg ? '' : text;
  cancelRun();
  stop();
  cue(0);
  bus.emit('ended');
  const M = buf && mergeLines(S.lines, L, own || L.some(x => x.t != null), before);
  S.zhAs = zhAs;
  movedN = M ? M.moved : 0;
  if (M && o.all && L.every(x => x.t == null)) {
    S.text = kept_;
    S.lines = M.lines.map(x => ({ ...x, t: null, wt: null, e: null, end: null, fix: false, weak: false }));
    for (const x of S.lines) for (const k of ['pin', 'heard', 'seen']) delete x[k];
    S.baked = false;
    setSel(-1);
    setShow([]);
    refresh();
    commit();
    bus.emit('words');
    if (!canHear()) return 'tap';
    autoAlign(null, null, true);
    return 'all';
  }
  if (M && !o.all) {
    S.text = kept_;
    S.lines = M.lines;
    setSel(-1);
    const n = M.redo.size,
      hear = n && canHear();
    if (n && !hear) guessTimes(S.lines, M.redo);
    if ((n && !hear) || M.moved) settle(false);
    else {
      build();
      bus.emit('settled');
      build();
    }
    refresh();
    commit();
    bus.emit('words');
    if (!n) return M.moved ? 'moved' : 'kept';
    if (!hear) return 'guess';
    autoAlign(null, M.redo, true);
    return 'some';
  }
  S.text = kept_;
  S.lines = L;
  S.miss = [];
  if (film && S.film) for (const x of L) Object.assign(x, FILM_BG());
  S.baked = false;
  setSel(-1);
  if (!S.ttl && head) S.ttl = head.split(/\s[-–—]\s/)[0];
  const timed = L.some(x => x.t != null);
  /* 多数歌词文件只写了每句的时间，句子里每个字的时间是按长短估的 */
  S.est = L.some(x => x.t != null && !x.wt && toks(x.text).length > 1);
  for (const x of L) if (x.wt && x.wt.every(t => t != null)) x.heard = true;
  putOn(tpl || suggestNow());
  if (timed) {
    if (tooLong(L)) splitSections(L);
    settle(false);
  }
  refresh();
  commit();
  bus.emit('words');
  if (timed) return 'timed';
  if (!canHear()) return 'tap';
  autoAlign(null, null, true);
  return 'auto';
}
/* 回到第 k 份以前的版本，那时候做的是另一段。声音换了，撤销就接不上了，要回来得再从“以前的版本”里换 */
async function pastPart(k) {
  const j = JSON.parse(past[k].j);
  flush();
  cancelRun();
  keepPast('退回之前');
  setState({ ...blank(), ...j, file: S.file, film: S.film, plain: S.plain });
  setSel(-1);
  if (!(await useBuffer(whole))) return false;
  forgetSteps();
  turnedBack();
  return true;
}
/* 没有歌词：把歌听一遍，写出草稿。langs 是唱的哪种语言，cut 是只做哪一段，tpl 是事先选好的模板。
   返回写出几句；没听出字是 0，中途取消或者换了歌是 null */
async function writeDown(langs, cut, tpl) {
  flush();
  cancelRun();
  stop();
  if (S.lines.length) keepPast('重新听写之前');
  if (!sameCut(cut, S.seg)) {
    S.seg = cut;
    S.full = '';
    if (!(await useBuffer(whole))) return null;
  }
  const me = ++runNo,
    b0 = buf;
  beginRun();
  try {
    const L = cutLines(await hearWords(langs, telling(me)));
    if (me !== runNo || b0 !== buf) return null;
    if (!L.length) return 0;
    setSel(-1);
    S.lines = L.map(W => draftLine(W));
    S.miss = [];
    S.text = S.full = '';
    S.draft = true;
    S.est = S.baked = false;
    splitSections(S.lines);
    putOn(tpl || suggestNow());
    settle(false);
    refresh();
    commit();
    bus.emit('words');
    return L.length;
  } catch (e) {
    if (me !== runNo) return null;
    throw e;
  } finally {
    endRun(me);
  }
}
/* 草稿校对完了。字改过，时间要重新对；歌刚听过，不用再等 */
function draftDone() {
  flush();
  for (const x of S.lines) for (const k of ['low', 'cho', 'pick', 'ai', 'fx', 'fix', 'pin', 'e']) delete x[k];
  for (const x of S.lines) x.sec = 0;
  S.draft = S.baked = false;
  setSel(-1);
  const tpl = S.tpl;
  putOn(tpl || suggestNow());
  commit();
  bus.emit('words');
  return autoAlign(null, null, true, true);
}
function closeSong() {
  stop();
  bufNo++;
  whole = null;
  putSong(null);
  setShow([]);
  setState(blank());
  forgetSteps();
  setSel(-1);
}
function fresh() {
  cancelRun();
  job('');
  closeSong();
  try {
    localStorage.removeItem(KEY);
  } catch (e) {}
  mem(WHEN, null);
  dropKept();
  setPast([]);
  putDraft('');
  for (const id in MEDIA) dropMedia(id);
  bus.emit('saved', '');
  refresh();
}
/* 看示例。示例不会写进浏览器，所以自己的歌和歌词都还在，退出时原样拿回来 */
async function openDemo() {
  const was = buf;
  say('正在准备示例……', 1);
  const d = await makeDemo();
  if (buf !== was || busy) {
    say('');
    return false;
  }
  cancelRun();
  job('');
  closeSong();
  setPast(null);
  setState({ ...blank(), demo: true, lines: d.lines, ttl: '把歌放进来', sub: '歌词会一个词一个词踩上节拍' });
  setSel(-1);
  forgetSteps();
  if (!(await useBuffer(d.buffer))) return false;
  putOn('dusk');
  settle(false);
  refresh();
  commit();
  bus.emit('saved', '示例不会保存');
  say('');
  return true;
}
async function leaveDemo() {
  if (!S.demo) return;
  closeSong();
  bus.emit('saved', '');
  await restore();
}
/* 旧项目没有的自动选择（副歌、画面、花样）补上并记住，以后改歌词不会牵动别的句子 */
function keepLook() {
  if (!S.lines.length || !buf) return;
  build();
  if (S.lines.every(x => x.cho == null)) markChorus();
  bus.emit('settled');
  build();
}
/* 把用到、但还没读进来的照片和视频从浏览器里拿出来 */
function wakeMedia() {
  for (const id of mediaIds())
    if (!MEDIA[id])
      keptFile(id === S.film ? 'song' : id)
        .then(f => f && !MEDIA[id] && addMedia(id, f).then(paint))
        .catch(() => {});
}
bus.on('back', wakeMedia);
/* 打开页面时恢复上次的项目 */
async function restore(d) {
  if (!d || !d.lines)
    try {
      d = JSON.parse(localStorage.getItem(KEY));
    } catch (e) {
      d = null;
    }
  if (d && d.lines && !d.demo) {
    setState({ ...blank(), ...oldLook(d) });
    if (d.ear == null) S.snap = false;
  }
  if (S.style !== 'auto') {
    for (const x of S.lines) if (x.style == null) x.style = +S.style;
    S.style = 'auto';
  }
  refresh();
  setPast(await keptFile('past'));
  keepPast('打开时');
  if (S.lines.length || S.text) commit();
  bus.emit('words');
  if (S.lines.length) tidyMedia();
  wakeMedia();
  if (!S.file) return false;
  try {
    const f = await keptFile('song');
    if (!f || f.name !== S.file || buf) return false;
    const b = await AC().decodeAudioData(await f.arrayBuffer());
    if (buf || S.file !== f.name || !(await useBuffer(b))) return false;
    if (!S.baked && S.lines.some(x => x.t != null)) settle(false);
    keepLook();
    refresh();
    commit();
    return true;
  } catch (e) {
    return false;
  }
}
