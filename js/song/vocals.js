/* 只有人声的那一份。识别时分离出来的顺手留下；以前识别过、没留下的，要用时单独分一遍 */
let splitting = null; /* 正在分离人声的后台线程 */
let voc = null; /* 现在这首歌的人声，16kHz 单声道 */
const VOC_R = 16000;
function vocBuffer(x) {
  const b = AC().createBuffer(1, x.length, VOC_R),
    d = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) d[i] = x[i] / 32768;
  return b;
}
bus.on('vocals', x => {
  voc = x && x.length ? vocBuffer(x) : null;
  if (!voc) {
    stopVocals();
    setSolo(null);
  } else if (!S.demo) keepFile('voc', { file: S.file, dur, cut: S.seg, x });
});
const stopVocals = () => splitting && splitting.postMessage({ type: 'stop' });
/* 要识别了，就先让开 */
bus.on('state', () => working && stopVocals());
/* 拿到人声。没有就现分，几分钟的歌大约要几十秒 */
async function getVocals(on) {
  const k = buf;
  if (voc) return voc;
  const f = await keptFile('voc');
  if (f && f.file === S.file && Math.abs(f.dur - dur) < 0.05 && sameCut(f.cut, S.seg) && k === buf) return (voc = vocBuffer(f.x));
  dropHearing();
  const w = await engine('');
  if (k !== buf) return null;
  const c = await cutAudio(0, dur);
  if (k !== buf) return null;
  splitting = w;
  let q;
  try {
    q = await ask(w, { type: 'vocals', L: c.L, R: c.R }, [c.L.buffer, c.R.buffer], on);
  } finally {
    splitting = null;
  }
  if (k !== buf) return null;
  bus.emit('vocals', q.voc);
  return voc;
}
