/* 选画幅。成片下面的小菜单和挑样子那一页用的是同一份，换了预览马上变 */
const RATIOS = { h: ['横屏', 'B 站、YouTube'], v: ['竖屏', '抖音、视频号'], p: ['3:4', '小红书'], s: ['方形', '唱片风'] };
function setRatio(v) {
  if (busy || S.ratio === v) return;
  melt();
  S.ratio = v;
  sizeCanvas(v);
  cache.clear();
  paint();
  commit();
  bus.emit('ratio');
}
function ratioForm() {
  for (const b of document.querySelectorAll('#pRatio button,#rRatio button')) press(b, b.dataset.v === S.ratio);
  $('ratI').className = 'r' + S.ratio;
  $('ratN').textContent = (RATIOS[S.ratio] || RATIOS.h)[0];
}
for (const v in RATIOS) {
  const b = mk('button'),
    q = mk('button', '', RATIOS[v][0]);
  b.append(mk('i', 'r' + v), RATIOS[v][0], mk('small', '', RATIOS[v][1]));
  for (const e of [b, q]) {
    e.dataset.v = v;
    e.onclick = () => setRatio(v);
  }
  $('rRatio').append(b);
  $('pRatio').append(q);
}
bus.on('ratio refresh step', ratioForm);
/* 每种画幅里字的位置各记各的，换了之后拖动框、小卡片都要跟着变 */
bus.on('ratio', () => bus.emit('look'));
