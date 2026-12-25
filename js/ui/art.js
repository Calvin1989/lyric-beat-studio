/* “歌曲”这一栏：歌名、长短、专辑封面。封面在歌曲文件里带了就用它的，以前做的项目头一回用时再去找 */
const coverNo = SCENES.findIndex(s => s.n === '专辑封面'),
  coverUsed = () => show.some(s => s.st === coverNo && !mediaOf(s));
/* 把现在的封面画成一张方图，没有封面就是歌名做的那张 */
function drawArt(c) {
  const p = coverOr(),
    k = Math.min(p.w, p.h),
    q = c.getContext('2d');
  q.imageSmoothingQuality = 'high';
  q.drawImage(pic(p), (p.w - k) / 2, (p.h - k) / 2, k, k, 0, 0, c.width, c.height);
}
let artTried = '';
function artForm() {
  if (!onEdit() || !buf) return;
  if ((side === 'track' || coverUsed()) && !S.cover && !S.demo && artTried !== S.file) {
    artTried = S.file;
    findCover()
      .then(ok => {
        if (!ok) return;
        commit(true);
        recover();
      })
      .catch(() => {});
  }
  if (side !== 'track') return;
  $('trkN').textContent = S.ttl || nameOf(S);
  $('trkT').textContent = [S.sub, S.seg ? `只做 ${fmt(S.seg.a)}–${fmt(S.seg.b)}` : fmt(dur)].filter(Boolean).join('，');
  $('artGo').textContent = coverPic() ? '换一张' : '选一张图片';
  $('artNo').hidden = !coverPic();
  drawArt($('artC'));
}
/* 封面变了：预览、模板小图、背景小样都重新画 */
let artWas = '';
function recover() {
  artWas = S.cover;
  for (const [b, T] of tiles) if (b.parentNode === $('styles') && b.dataset.v === String(coverNo)) T.key = null;
  bus.emit('look');
  artForm();
  paint();
}
$('artGo').onclick = () => $('fArt').click();
onFiles('fArt', async ([f]) => {
  const id = await takeMedia(f);
  if (!id) return;
  melt();
  S.cover = id;
  after();
  tidyMedia();
  recover();
});
$('artNo').onclick = () => {
  melt();
  S.cover = 'none';
  after();
  recover();
};
bus.on('step side edited', artForm);
/* 撤销、重做把封面换了回来 */
bus.on('history', () => onEdit() && artWas !== S.cover && recover());
