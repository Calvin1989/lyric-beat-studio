/* 画面和时间轴中间的线：往上拖，歌声那一行变高，起音看得更清楚；往下拖，画面更大。双击恢复。
   高度记在浏览器里，不跟着项目走。窄屏地方小，不能拖，一直是平时的高度 */
const TALL = 'lyric-tl-h',
  TALL0 = 48,
  TALL_MIN = 24;
let tallWant = +mem(TALL) || TALL0,
  tallDrag = null;
/* 再高也要给画面留出 160 */
const tallMax = () => Math.max(TALL_MIN, Math.min(260, WH + $('stage').clientHeight - 160)),
  fitTall = () => setTall(narrow.matches ? TALL0 : clamp(tallWant, TALL_MIN, tallMax()));
function putTall(h, keep) {
  tallWant = Math.round(clamp(h, TALL_MIN, tallMax()));
  fitTall();
  $('split').setAttribute('aria-valuenow', tallWant);
  if (keep) mem(TALL, tallWant === TALL0 ? null : tallWant);
  paint();
}
$('split').onpointerdown = e => {
  if (e.button) return;
  e.preventDefault();
  $('split').setPointerCapture(e.pointerId);
  tallDrag = { y: e.clientY, h: WH };
};
$('split').onpointermove = e => tallDrag && putTall(tallDrag.h + tallDrag.y - e.clientY);
$('split').onpointerup = $('split').onpointercancel = () => {
  if (tallDrag) putTall(tallWant, true);
  tallDrag = null;
};
$('split').ondblclick = () => putTall(TALL0, true);
$('split').onkeydown = e => {
  const d = { ArrowUp: 12, ArrowDown: -12 }[e.key];
  if (!d) return;
  e.preventDefault();
  e.stopPropagation();
  putTall(WH + d, true);
};
/* 窗口变矮了，先保住画面；变回来又是原来的高度 */
addEventListener('resize', fitTall);
bus.on('fine', on => on && requestAnimationFrame(fitTall));
