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
      sub: (tg.artist ? tg.artist + ' · ' : '') + '歌迷自制歌词视频'
    });
    setSel(-1);
    forgetSteps();
  }
  idb('readwrite', s => s.put(f, 'song')).catch(() => {});
  setShow([]);
  if (!(await useBuffer(b))) return null;
  if (again && !S.baked) settle(false);
  refresh();
  commit();
  say('');
  return { again, lyrics: tg.lyrics || '' };
}
/* 放歌词并开始对。返回 'none' 没读到，'timed' 歌词自带时间，'auto' 开始自动对齐，'tap' 这种语言要自己打点 */
function loadLyrics(text) {
  const L = parse(text);
  if (!L.length) return 'none';
  cancelRun();
  stop();
  cue(0);
  bus.emit('ended');
  S.text = text;
  S.lines = L;
  S.baked = false;
  setSel(-1);
  if (!S.ttl && head) S.ttl = head.split(/\s[-–—]\s/)[0];
  const timed = L.some(x => x.t != null);
  if (timed) {
    if (tooLong(L)) splitSections(L);
    settle(false);
  }
  refresh();
  commit();
  bus.emit('words');
  if (timed) return 'timed';
  if (!canHear()) return 'tap';
  autoAlign();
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
  idb('readwrite', s => s.clear()).catch(() => {});
  for (const k in MEDIA) {
    const m = MEDIA[k];
    if (m.v) {
      m.v.pause();
      m.v.src = '';
    }
    delete MEDIA[k];
  }
  bus.emit('saved', '');
  refresh();
}
async function openDemo() {
  say('正在准备示例……', 1);
  const d = await makeDemo();
  if (buf) return false;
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
  for (const id of mediaIds())
    idb('readonly', s => s.get(id))
      .then(f => f && !MEDIA[id] && addMedia(id, f).then(paint))
      .catch(() => {});
  if (!S.file) return false;
  try {
    const f = await idb('readonly', s => s.get('song'));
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
