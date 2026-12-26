/* 选画面尺寸。播放键旁的小菜单、选模板那一页、导出，三处用的是同一份，换了预览马上变 */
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
  for (const b of document.querySelectorAll('.ratios button,#pRatio button,#dRatio button')) press(b, b.dataset.v === S.ratio);
  $('ratI').className = 'r' + S.ratio;
  $('ratN').textContent = RATIOS[S.ratio][0];
}
for (const v in RATIOS) {
  const add = (box_, ...parts) => {
    const b = mk('button');
    b.append(...parts);
    b.dataset.v = v;
    b.onclick = () => setRatio(v);
    box_.append(b);
  };
  for (const id of ['pRatio', 'dRatio']) add($(id), RATIOS[v][0]);
  for (const e of document.querySelectorAll('.ratios')) add(e, mk('i', 'r' + v), RATIOS[v][0], mk('small', '', RATIOS[v][1]));
}
bus.on('ratio refresh step', ratioForm);
/* 每种画幅里字的位置各记各的，换了之后拖动框、小卡片都要跟着变 */
bus.on('ratio', () => bus.emit('look'));
