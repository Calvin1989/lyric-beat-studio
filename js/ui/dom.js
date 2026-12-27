/* 页面小工具：找元素、造元素、选文件、按住连续触发 */
const $ = i => document.getElementById(i),
  press = (b, on) => b.setAttribute('aria-pressed', !!on);
const mk = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
/* 复制一段文字。直接双击打开的网页有时不让用新的办法，就用老办法 */
async function copyText(s) {
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch (e) {
    const t = mk('textarea');
    t.value = s;
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}
/* 下拉框的选项。O 里的值可以直接是名字，也可以是带 n 的一条；first 是排在最前面的几项 */
const fillSelect = (id, O, first = []) =>
  $(id).replaceChildren(...[...first, ...Object.entries(O).map(([k, v]) => [k, v.n || v])].map(([k, n]) => new Option(n, k)));
/* 下拉框里列出每一句，值是第几个 */
const lineOpts = () => show.map((s, n) => new Option(`${fmt(s.t)}  ${S.lines[s.i].text}`, n));
/* 按的是哪个方向键，返回往哪边 [x, y]；别的键返回空 */
const arrowOf = e => ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] })[e.key];
/* 点按钮选文件。选过的马上清掉，同一个文件才能再选一次 */
function onFiles(id, fn) {
  $(id).onchange = e => {
    const fs = [...e.target.files];
    e.target.value = '';
    if (fs.length) fn(fs);
  };
}
/* 单行输入框里按回车。输入法正在选词时不算 */
const onEnter = (id, fn) => {
  $(id).onkeydown = e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    fn();
  };
};
/* 趁浏览器空闲再做 */
const later = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 300 }) : fn => setTimeout(fn, 30);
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
