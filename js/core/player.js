/* 播放器 */
let ac,
  vol,
  buf = null,
  src = null,
  playing = false,
  c0 = 0,
  p0 = 0,
  pos = 0,
  dur = 1,
  rate = 1,
  loopSel = false,
  stopAt = null,
  backTo = 0;
const AC = () => {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    vol = ac.createGain();
    vol.connect(ac.destination);
    bus.emit('sound');
  }
  return ac;
};
/* 只听人声时放这一份，导出永远用原来的歌 */
let solo = null;
const heardNow = () => solo || buf;
function setSolo(b) {
  if (solo === b) return;
  const t = now(),
    was = playing;
  if (was) stop();
  solo = b;
  dropMel();
  if (was) start(t, stopAt, backTo);
  bus.emit('solo', !!b);
}
/* 原速用声音缓冲播放，最准；变速改用播放器元素，这样快放、慢放都不会变调 */
let mel = null,
  melFor = null,
  melSrc = null,
  viaMel = false;
/* 变速用的那份声音有几十 MB，换歌就放掉 */
function dropMel() {
  if (!mel) return;
  mel.onended = null;
  mel.pause();
  melSrc.disconnect();
  URL.revokeObjectURL(mel.src);
  mel.removeAttribute('src');
  mel = melFor = melSrc = null;
  viaMel = false;
}
function wavBlob(b) {
  const n = b.length,
    L = b.getChannelData(0),
    R = b.numberOfChannels > 1 ? b.getChannelData(1) : L,
    o = new DataView(new ArrayBuffer(44)),
    d = new Int16Array(n * 2),
    w = (p, t) => [...t].forEach((c, i) => o.setUint8(p + i, c.charCodeAt(0)));
  for (let i = 0; i < n; i++) {
    d[i * 2] = clamp(L[i], -1, 1) * 32767;
    d[i * 2 + 1] = clamp(R[i], -1, 1) * 32767;
  }
  w(0, 'RIFF');
  o.setUint32(4, 36 + n * 4, true);
  w(8, 'WAVEfmt ');
  o.setUint32(16, 16, true);
  o.setUint16(20, 1, true);
  o.setUint16(22, 2, true);
  o.setUint32(24, b.sampleRate, true);
  o.setUint32(28, b.sampleRate * 4, true);
  o.setUint16(32, 4, true);
  o.setUint16(34, 16, true);
  w(36, 'data');
  o.setUint32(40, n * 4, true);
  return new Blob([o.buffer, d.buffer], { type: 'audio/wav' });
}
/* 声音的时钟一跳一跳的，有的电脑 10 毫秒才走一下，照着它画，镜头会一顿一顿。所以画面自己匀速往前走，
   只拿声音的时钟慢慢校准；差得多了才直接跳过去。clock：ms 那一刻画面走到 t 秒；at 正在画的这一帧是什么时刻 */
const heardAt = () => (viaMel ? mel.currentTime : p0 + ac.currentTime - c0 - (ac.outputLatency || ac.baseLatency || 0)),
  clock = { ms: 0, t: 0, n: 0, at: 0 },
  now = () => (playing ? clamp(clock.t + (((clock.at || performance.now()) - clock.ms) / 1000) * (viaMel ? rate : 1), p0, dur) : pos);
function setClock(ms) {
  const t = clock.t + ((ms - clock.ms) / 1000) * (viaMel ? rate : 1),
    off = heardAt() - t;
  /* 刚开始放的时候校得快一点 */
  clock.t = Math.abs(off) > 0.12 ? t + off : t + off * (clock.n++ < 20 ? 0.2 : 0.03);
  clock.ms = ms;
}
function stop() {
  if (playing) pos = now();
  if (src) {
    src.onended = null;
    try {
      src.stop();
    } catch (e) {}
    src = null;
  }
  if (mel) {
    mel.onended = null;
    mel.pause();
  }
  playing = false;
  bus.emit('play');
}
/* until 给了就只播到那里，然后回到 home（用来试听一句） */
let startNo = 0;
let repeatPart = false;
async function start(p = pos, until = null, home = 0, repeat = false) {
  if (!buf || busy) return;
  const me = ++startNo,
    c = AC();
  if (c.state !== 'running') await c.resume();
  if (me !== startNo) return;
  stop();
  repeatPart = repeat;
  stopAt = until;
  backTo = home;
  pos = p0 = p >= dur - 0.05 ? 0 : Math.max(0, p);
  const done = () => {
    if (repeat && playing && me === startNo) return start(p, until, home, true);
    stop();
    pos = 0;
    bus.emit('ended');
    paint();
  };
  viaMel = rate !== 1;
  if (viaMel) {
    if (melFor !== heardNow()) {
      dropMel();
      mel = new Audio(URL.createObjectURL(wavBlob(heardNow())));
      mel.preservesPitch = true;
      melSrc = c.createMediaElementSource(mel);
      melSrc.connect(vol);
      melFor = heardNow();
    }
    mel.currentTime = pos;
    mel.playbackRate = rate;
    try {
      await mel.play();
    } catch (e) {
      return;
    }
    if (me !== startNo) return;
    mel.onended = done;
  } else {
    src = c.createBufferSource();
    src.buffer = heardNow();
    src.connect(vol);
    src.start(0, pos);
    c0 = c.currentTime;
    src.onended = done;
  }
  playing = true;
  Object.assign(clock, { ms: performance.now(), t: heardAt(), n: 0, at: 0 });
  bus.emit('play');
  requestAnimationFrame(ms => tickPlay(me, ms));
}
function tickPlay(me, ms) {
  if (!playing || me !== startNo) return;
  setClock(ms);
  clock.at = ms;
  if (stopAt != null && now() >= stopAt) {
    if (repeatPart) {
      clock.at = 0;
      return start(backTo, stopAt, backTo, true);
    }
    clock.at = 0;
    stop();
    pos = backTo;
    stopAt = null;
    paint();
    return;
  }
  if (loopSel && stopAt == null && sel >= 0 && !tap && !S.plain) {
    const x = show.find(s => s.i === sel);
    if (x && now() > x.end + 0.15) {
      clock.at = 0;
      start(Math.max(0, x.t - 0.4));
      return;
    }
  }
  paint();
  clock.at = 0;
  requestAnimationFrame(q => tickPlay(me, q));
}
function seek(t) {
  t = clamp(t, 0, dur);
  if (playing && stopAt != null) stop();
  if (playing) start(t);
  else {
    pos = t;
    paint();
  }
}
/* 拖着播放头找位置：正在放的话先停声，松手从新的地方接着放 */
let goOn = false;
function scrub(t) {
  if (playing) {
    goOn = stopAt == null;
    stop();
  }
  seek(t);
}
/* 松手。返回是不是接着放了 */
function dropHead() {
  const on = goOn;
  goOn = false;
  if (on) start();
  return on;
}
/* 换歌。b 为空表示没有歌 */
function putSong(b) {
  stop();
  if (b !== buf) dropMel();
  buf = b;
  dur = b ? b.duration : 1;
  pos = 0;
}
const cue = t => (pos = t) /* 只挪播放头，不出声 */,
  setRate = v => (rate = v),
  setLoop = v => (loopSel = v);
