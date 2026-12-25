/* 专辑封面：用到这个背景时，面板最上面就能换封面。歌曲文件里带了就用它的，以前做的项目头一回用时再去找 */
let artTried = '';
const coverNo = SCENES.findIndex(s => s.n === '专辑封面'),
  artUsed = () => page === 'look' && ['tpl', 'bg'].includes(subNow()) && show.some(s => s.st === coverNo && !mediaOf(s));
function artForm() {
  const on = artUsed(),
    m = coverPic();
  $('artF').hidden = !on;
  if (!on) return;
  $('artN').textContent = m ? '' : '还没有封面，先用歌名顶着';
  $('artGo').textContent = m ? '换一张' : '选一张图片';
  $('artNo').hidden = !m;
  const c = $('artC').getContext('2d'),
    p = coverOr(),
    k = Math.min(p.w, p.h);
  c.imageSmoothingQuality = 'high';
  c.drawImage(pic(p), (p.w - k) / 2, (p.h - k) / 2, k, k, 0, 0, 112, 112);
  if (!S.cover && !S.demo && artTried !== S.file) {
    artTried = S.file;
    findCover()
      .then(ok => {
        if (!ok) return;
        commit(true);
        recover();
      })
      .catch(() => {});
  }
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
async function setCover(f) {
  const id = f && (await takeMedia(f));
  if (!id) return false;
  melt();
  S.cover = id;
  after();
  tidyMedia();
  recover();
  return true;
}
$('artGo').onclick = () => $('fArt').click();
$('fArt').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  setCover(f);
};
$('artNo').onclick = () => {
  melt();
  S.cover = 'none';
  after();
  recover();
};
bus.on('step tab edited form', artForm);
/* 撤销、重做把封面换了回来 */
bus.on('history', () => page === 'look' && artWas !== S.cover && recover());
