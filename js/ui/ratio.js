/* 选画面尺寸。播放键旁的小菜单和导出用的是同一份，换了预览马上变。
   [叫什么, 发到哪儿]：导出时先写发到哪儿，人知道自己要发哪儿，不一定知道要多大 */
const RATIOS = { v: ['竖屏', '抖音、视频号'], h: ['横屏', 'B 站、YouTube'], p: ['3:4', '小红书'], s: ['方形', '朋友圈'] };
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
  for (const b of document.querySelectorAll('.ratios button')) press(b, b.dataset.v === S.ratio);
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
  for (const e of document.querySelectorAll('.ratios')) {
    const T = e.matches('.four') ? [...RATIOS[v]].reverse() : RATIOS[v];
    add(e, mk('i', 'r' + v), T[0], mk('small', '', T[1]));
  }
}
bus.on('ratio refresh step', ratioForm);
