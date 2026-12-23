/* 界面动效，全在这一个文件里。规则：点下去立刻有反应；东西从哪来到哪去要看得见；中途再点能接着变，不用等动画放完。
   系统里开了“减少动态效果”的，这里全部直接到位 */
const calm = matchMedia('(prefers-reduced-motion:reduce)'),
  EASE = 'cubic-bezier(.22,.8,.24,1)';
/* 新出现的东西：从旁边一点点的位置滑进来 */
function enter(el, { x = 0, y = 0, s = 1, ms = 300, delay = 0 } = {}) {
  if (calm.matches || !el.getClientRects().length) return;
  el.animate(
    [
      { opacity: 0, transform: `translate(${x}px,${y}px) scale(${s})` },
      { opacity: 1, transform: 'none' }
    ],
    { duration: ms, delay, easing: EASE, fill: 'backwards' }
  );
}
/* 预览画面此刻在屏幕上的位置，动画放到一半时也准 */
function viewNow() {
  const r = cv.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: cv.width * Math.min(r.width / cv.width, r.height / cv.height) };
}
/* 版面变了，预览从原来的位置和大小滑到新的，不会一下子跳过去 */
let gliding = null;
function glideView(change) {
  const a = viewNow();
  if (gliding) gliding.cancel();
  change();
  const b = viewNow();
  if (calm.matches || !a || !b || Math.hypot(a.x - b.x, a.y - b.y) + Math.abs(a.w - b.w) < 2) return;
  gliding = cv.animate([{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px) scale(${a.w / b.w})` }, { transform: 'none' }], {
    duration: 380,
    easing: EASE
  });
}
/* 换样子、换句子：先留住旧画面，再让它化开，露出新的 */
const ghost = mk('canvas');
ghost.id = 'ghost';
ghost.hidden = true;
let melting = null;
function melt(ms = 260) {
  if (calm.matches || !buf || !cv.clientWidth || busy) return;
  const k = Math.min(
      1,
      (cv.clientWidth * (devicePixelRatio || 1)) / cv.width,
      (cv.clientHeight * (devicePixelRatio || 1)) / cv.height
    ),
    w = Math.max(2, Math.round(cv.width * k)),
    h = Math.max(2, Math.round(cv.height * k));
  if (melting) melting.cancel();
  if (ghost.width !== w || ghost.height !== h) {
    ghost.width = w;
    ghost.height = h;
  }
  ghost.getContext('2d').drawImage(cv, 0, 0, w, h);
  ghost.hidden = false;
  const m = (melting = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }));
  m.onfinish = () => {
    if (melting === m) ghost.hidden = true;
  };
}
/* 一个数值平滑地走到目标。返回的函数用来中途停下 */
function tween(ms, fn, end) {
  if (calm.matches) {
    fn(1);
    end && end();
    return () => {};
  }
  const t0 = performance.now();
  let on = true;
  const go = () => {
    if (!on) return;
    const p = clamp((performance.now() - t0) / ms);
    fn(out(p));
    if (p < 1) requestAnimationFrame(go);
    else {
      on = false;
      end && end();
    }
  };
  go();
  return () => (on = false);
}
/* 选项条上的底色滑到新选的那一格。没有选中的就收起来 */
for (const s of document.querySelectorAll('.seg,#ltabs')) {
  const put = () => {
    const b = [...s.children].find(b => b.matches('[aria-pressed=true],[aria-selected=true],[aria-current]'));
    if (!b || !b.offsetWidth) {
      s.classList.remove('slid');
      return;
    }
    s.style.setProperty('--tx', b.offsetLeft + 'px');
    s.style.setProperty('--tw', b.offsetWidth + 'px');
    requestAnimationFrame(() => s.classList.add('slid'));
  };
  new MutationObserver(put).observe(s, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-pressed', 'aria-selected', 'aria-current']
  });
  new ResizeObserver(put).observe(s);
}
bus.on('refresh', () => melt());
