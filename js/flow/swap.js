/* 同一首歌换一个音源：换高清版、伴奏版、现场版。歌词、时间、样子都留着。
   原来的整个收进“我的项目”，换坏了也不怕 */
/* 两个音源差多少秒：拿鼓点的起伏对着滑，滑到最吻合的地方。说不准就返回 null */
function shiftBetween(A, B) {
  const a = A.e,
    b = B.e,
    M = Math.min(Math.round(45 * A.fr), a.length >> 1, b.length >> 1),
    C = new Float32Array(2 * M + 1);
  for (let d = -M; d <= M; d++) {
    let s = 0,
      x = 0,
      y = 0;
    for (let i = Math.max(0, -d), z = Math.min(a.length, b.length - d); i < z; i++) {
      const p = a[i],
        q = b[i + d];
      s += p * q;
      x += p * p;
      y += q * q;
    }
    C[d + M] = x && y ? s / Math.sqrt(x * y) : 0;
  }
  let k = 0;
  for (let i = 1; i < C.length; i++) if (C[i] > C[k]) k = i;
  let next = 0;
  for (let i = 0; i < C.length; i++) if (Math.abs(i - k) > 0.2 * A.fr) next = Math.max(next, C[i]);
  return C[k] > 0.3 && C[k] > next * 1.2 ? (k - M) / A.fr : null;
}
/* 返回 { d 整体挪了几秒，说不准是 null }；没换成返回 null */
async function swapSong({ f, b }) {
  if (busy || S.demo || !buf || !S.lines.length) return null;
  cancelRun();
  stop();
  if (!(await stow())) return null;
  /* 只做一段时，也拿两首整首的来比，一小段说不准 */
  const seg = S.seg;
  if (seg) {
    S.seg = null;
    if (!(await useBuffer(whole))) return null;
  }
  const e0 = EV,
    name = nameOf(S);
  /* 原来的歌是视频、画面正当背景用着：它不再是“歌曲自带的画面”，单独存一份 */
  if (S.film && mediaIds().has(S.film)) {
    const v = await keptFile('song');
    if (v) await keepFile(S.film, v);
  }
  S.film = '';
  S.file = f.name;
  S.name = name.replace(/ 新音源$/, '') + ' 新音源';
  await keepFile('song', f);
  /* 听歌的结果是上一个音源的，用不上了 */
  await keepFile('heard', null);
  await keepFile('voc', null);
  if (!(await useBuffer(b))) return null;
  const d = e0 ? shiftBetween(e0, EV) : null;
  if (seg) {
    /* 把范围挪到新音源里的同一段，歌词就不用动；挪到头了，差多少再挪歌词 */
    const a = seg.a + (d || 0);
    S.seg = { a: Math.max(0, a), b: Math.min(whole.duration, seg.b + (d || 0)) };
    if (!(await useBuffer(whole))) return null;
    if (a < 0) mapTimes(t => t + a);
  } else if (d && Math.abs(d) > 0.02) mapTimes(t => t + d);
  build();
  forgetSteps();
  setPast([]);
  savePast();
  refresh();
  commit();
  bus.emit('opened');
  return { d };
}
