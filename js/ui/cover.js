/* 存成图片的两样：封面，停在哪一帧就用哪一帧，加上标题；整幅画报，把整首歌的画铺开。预览盖在平时的画面上，一放歌就让开 */
let cov = null /* 正在做哪一样，封面还有标题那几项 */,
  covNo = 0,
  covFor = '';
/* 标题：和画面里一样的剪纸大字，小字写在纸条上 */
function coverTitle(w, h) {
  const u = Math.min(w, h),
    k = cov.size,
    c = fit('CV' + cov.ttl + k, toks(cov.ttl), w * 0.88, h * (w > h ? 0.5 : 0.36) * k, 1.1, u * 0.36 * k),
    sub = cov.sub.trim(),
    tot = c.h + (sub ? u * 0.13 : 0),
    y = { top: h * (w > h ? 0.06 : 0.16) + c.h / 2, mid: h / 2 - (tot - c.h) / 2, low: h * (w > h ? 0.94 : 0.82) - tot + c.h / 2 }[cov.y],
    C = skinNow().cut[1];
  c.items.forEach((o, i) => putBit(bitOf(o.w.w, c.z, o.c, 'cut', C[i % 3 === 1 ? 1 : 0]), c.z, w / 2 + o.x, y + o.y, (rnd(i * 3 + 5) - 0.5) * 0.09));
  if (sub) drawTr({ L: { tr: sub }, seed: 5, t: -9 }, w / 2, y + c.h / 2 + u * 0.075, w * 0.8, 9);
}
async function drawStill() {
  if (!cov) return;
  const me = ++covNo,
    P = $('cprev');
  if (cov.whole) {
    $('csafe').hidden = true;
    fullSize(true);
    await wholePic(P, () => me === covNo, cov.words);
    if (me === covNo) fullSize(false);
    return;
  }
  const t = still(now());
  await mediaAt(t);
  if (me !== covNo || !cov) return;
  [P.width, P.height] = SIZES[cov.r];
  cache.clear();
  const b = { ...beatAt(t), p: 0.4 };
  onCanvas(
    P,
    () => {
      pen.bare = true;
      pen.hush = !cov.lyric;
      frame(t);
      if (cov.ttl.trim()) coverTitle(P.width, P.height);
    },
    b
  );
  cache.clear();
  $('csafe').hidden = cov.r !== 'v';
}
let covT = 0;
const covSoon = () => {
  clearTimeout(covT);
  covT = setTimeout(drawStill, 40);
};
/* 预览框和平时的画面一样居中，留一样的边 */
function covView() {
  $('covV').hidden = !cov || playing || busy;
  if (cov && !cov.whole && !playing && !busy) covSoon();
}
/* 拼整幅画报。拼好以前先放着现在这一帧 */
let wholeDone = null;
function wholeNew(words) {
  cov = { whole: 1, words };
  for (const b of $('wWords').children) press(b, !!b.dataset.v === words);
  shrinkTo($('cprev'), cv, 90);
  covView();
  wholeDone = drawStill();
}
$('wWords').onclick = e => {
  const v = e.target.dataset.v;
  if (v != null && cov?.whole && !!v !== cov.words) wholeNew(!!v);
};
bus.on('kind', async k => {
  cov = null;
  covNo++;
  fullSize(false);
  covView();
  if (!['cover', 'whole'].includes(k)) return;
  stop();
  if (k === 'whole') {
    wholeNew(true);
    return;
  }
  /* 换了歌，标题重新填；同一首歌里改过的都留着 */
  if (covFor !== S.file + S.ttl + S.sub) {
    covFor = S.file + S.ttl + S.sub;
    $('cttl').value = S.ttl;
    $('csub').value = S.sub;
    $('cr').value = S.ratio;
    $('cy').value = 'mid';
    $('csize').value = 1;
    $('clyr').checked = false;
  }
  cov = {};
  covRead();
  covView();
  await loadFonts();
  await needWorld();
});
const covRead = () =>
  Object.assign(cov, {
    ttl: $('cttl').value,
    sub: $('csub').value,
    r: $('cr').value,
    y: $('cy').value,
    size: +$('csize').value,
    lyric: $('clyr').checked
  });
for (const id of ['cttl', 'csub', 'cr', 'cy', 'csize', 'clyr'])
  $(id).oninput = () => {
    if (!cov || cov.whole) return;
    covRead();
    covSoon();
  };
bus.on('play paint', covView);
async function saveStill() {
  stop();
  const c = cov;
  /* 画报预览的就是成品，拼好了直接存，不再拼一遍 */
  await (c.whole ? wholeDone : drawStill());
  if (cov !== c) return null;
  const b = await new Promise(ok => $('cprev').toBlob(ok, 'image/jpeg', 0.92));
  return { n: fileName(c.whole ? (c.words ? ' 画报.jpg' : ' 画报 无字.jpg') : ' 封面.jpg'), b };
}
