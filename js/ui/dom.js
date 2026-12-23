/* 页面小工具：找元素、造元素、按住连续触发 */
const $ = i => document.getElementById(i),
  press = (b, on) => b.setAttribute('aria-pressed', !!on);
const mk = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
/* 按住不放会连续调 */
function holdBtn(id, fn) {
  const b = $(id);
  let t = 0,
    held = false;
  const off = () => {
    clearTimeout(t);
    t = 0;
  };
  b.onpointerdown = e => {
    if (e.button) return;
    held = false;
    const go = () => {
      held = true;
      fn();
      t = setTimeout(go, 110);
    };
    t = setTimeout(go, 420);
  };
  b.onpointerup = b.onpointerleave = b.onpointercancel = off;
  b.onclick = () => {
    if (!held) fn();
    held = false;
  };
}
