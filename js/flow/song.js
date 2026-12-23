/* 放歌、放歌词、新建、示例。只管数据；页面怎么显示由 ui 层决定 */
let bufNo = 0;
async function useBuffer(b) {
  const me = ++bufNo;
  forgetHeard();
  putSong(b);
  await analyse(b, () => me === bufNo);
  if (me !== bufNo) return false;
  applyBeats();
  bus.emit('song');
  return true;
}
/* 放一首歌。返回 { again 是不是接着上次的项目, lyrics 文件自带的歌词 }，读不出来返回 null */
async function loadSong(f) {
  cancelRun();
  bus.emit('ended');
  say('正在读取歌曲……', 1);
  let b, tg;
  try {
    const ab = await f.arrayBuffer();
    tg = tags(ab);
    b = await AC().decodeAudioData(ab);
  } catch (e) {
    say('这个文件读不出来。.ncm、.mgg 这类加密格式不支持，请换成 MP3、FLAC 或 WAV。', 1);
    return null;
  }
  if (ac.state !== 'running') ac.resume();
  const again = S.file === f.name && !buf && S.lines.some(x => x.t != null),
    old = S;
  if (!again) {
    setState({
      ...blank(),
      ratio: old.ratio,
      theme: old.theme || '',
      font: old.font ?? null,
      boost: old.boost || 'mid',
      file: f.name,
      ttl: tg.title || f.name.replace(/\.[^.]+$/, ''),
      sub: tg.artist || ''
    });
    setSel(-1);
    forgetSteps();
  }
  keepFile('song', f);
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
   在原来的基础上改的：'kept' 时间都不用动，'some' 正在重新听改过的几句，'guess' 改过的几句要跟着点 */
function loadLyrics(text, film) {
  const was = lyricText(),
    own = was === S.text,
    L = parse(text);
  if (!L.length) return 'none';
  cancelRun();
  stop();
  cue(0);
  bus.emit('ended');
  /* 新贴的歌词自带时间、原来的没有，说明是想换成那份时间 */
  const M = buf && !(L.some(x => x.t != null) && !/\[\d+:\d|-->/.test(was)) && mergeLines(S.lines, L, own);
  if (M) {
    S.text = text;
    S.lines = M.lines;
    setSel(-1);
    const n = M.redo.size,
      hear = n && canHear();
    if (n && !hear) guessTimes(S.lines, M.redo);
    if (n && !hear) settle(false);
    else {
      build();
      bus.emit('settled');
      build();
    }
    refresh();
    commit();
    bus.emit('words');
    if (!n) return 'kept';
    if (!hear) return 'guess';
    autoAlign(null, M.redo, true);
    return 'some';
  }
  S.text = text;
  S.lines = L;
  if (film && S.film) for (const x of L) Object.assign(x, FILM_BG());
  S.baked = false;
  setSel(-1);
  if (!S.ttl && head) S.ttl = head.split(/\s[-–—]\s/)[0];
  const timed = L.some(x => x.t != null);
  /* 多数歌词文件只写了每句的时间，句子里每个字的时间是按长短估的 */
  S.est = L.some(x => x.t != null && !x.wt && toks(x.text).length > 1);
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
function closeSong() {
  stop();
  bufNo++;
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
  dropKept();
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
  setState({ ...blank(), demo: true, lines: d.lines, ttl: '把歌放进来', sub: '歌词会一个词一个词踩上节拍' });
  setSel(-1);
  forgetSteps();
  if (!(await useBuffer(d.buffer))) return false;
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
const dirty = () => !S.demo && (buf || S.lines.length);
/* 旧项目没有的自动选择（副歌、画面、花样）补上并记住，以后改歌词不会牵动别的句子 */
function keepLook() {
  if (!S.lines.length || !buf) return;
  build();
  if (S.lines.every(x => x.cho == null)) markChorus();
  bus.emit('settled');
  build();
}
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
  if (S.lines.length || S.text) commit();
  bus.emit('words');
  if (S.lines.length) tidyMedia();
  for (const id of mediaIds())
    keptFile(id === S.film ? 'song' : id)
      .then(f => f && !MEDIA[id] && addMedia(id, f).then(paint))
      .catch(() => {});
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
