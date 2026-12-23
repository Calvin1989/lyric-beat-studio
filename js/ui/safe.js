/* 平台遮挡参考线：只盖在预览上给人看，不会进到视频里 */
const safeOn = () => S.ratio === 'v' && SAFE[S.safe] && stepNo > 2;
function safeView() {
  const box_ = $('safeG'),
    on = safeOn();
  $('safeF').hidden = S.ratio !== 'v';
  $('safe').value = S.safe || '';
  box_.hidden = !on;
  if (!on) return;
  const r = cvRect(),
    k = (r.k * cv.width) / 1080;
  Object.assign(box_.style, { left: r.x + 'px', top: r.y + 'px', width: cv.width * r.k + 'px', height: cv.height * r.k + 'px' });
  box_.replaceChildren(
    ...SAFE[S.safe].A.map(([x, y, w, h, n]) => {
      const d = mk('i', '', n);
      Object.assign(d.style, { left: x * k + 'px', top: y * k + 'px', width: w * k + 'px', height: h * k + 'px' });
      return d;
    })
  );
}
$('safe').innerHTML =
  '<option value="">不显示</option>' +
  Object.entries(SAFE)
    .map(([k, s]) => `<option value="${k}">${s.n}（大致位置）</option>`)
    .join('');
$('safe').onchange = e => {
  S.safe = e.target.value;
  safeView();
  commit();
  if (S.safe) say('红色的地方会被按钮和文案挡住。回到第 3 步，可以直接在预览上把歌词拖开。', 1);
};
new ResizeObserver(safeView).observe($('stage'));
bus.on('step ratio refresh', safeView);
