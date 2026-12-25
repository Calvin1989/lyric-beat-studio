/* 界面图标：统一 20 格、1.6 线宽的简单线条 */
const LINES_ = {
  lyrics: '<path d="M3.500 5h13M3.500 9h7.500M3.500 13h5"/><path d="M13.500 15V8.800l3.200 1.400"/><circle cx="12" cy="15" r="1.600"/>',
  tpl: '<rect x="3" y="3.500" width="8" height="6" rx="1.200"/><rect x="13" y="3.500" width="4" height="6" rx="1.200"/><rect x="3" y="11.500" width="4" height="5" rx="1.200"/><rect x="9" y="11.500" width="8" height="5" rx="1.200"/>',
  text: '<path d="M4 6V4h12v2M10 4v12M7.500 16h5"/>',
  pic: '<rect x="3" y="4" width="14" height="12" rx="1.600"/><circle cx="7.200" cy="8" r="1.300"/><path d="M3.500 14l4-3.500 3 2.500 2.800-3L17 13.500"/>',
  deco: '<circle cx="6.500" cy="6.500" r="3"/><rect x="11.500" y="3.500" width="5.500" height="5.500" rx="1"/><path d="M10 11.500l4 5.500H6z"/>',
  down: '<path d="M6.500 8.500L10 12l3.500-3.500"/>',
  keys: '<rect x="2.500" y="5" width="15" height="10" rx="1.600"/><path d="M5.500 8h.01M8.500 8h.01M11.500 8h.01M14.500 8h.01M7 12h6"/>',
  sun: '<circle cx="10" cy="10" r="3.200"/><path d="M10 2.800v1.700M10 15.500v1.700M2.800 10h1.700M15.500 10h1.700M4.900 4.900l1.200 1.200M13.900 13.900l1.200 1.200M4.900 15.100l1.200-1.200M13.900 6.100l1.200-1.200"/>',
  moon: '<path d="M16 11.800A6.500 6.500 0 0 1 8.200 4a6.500 6.500 0 1 0 7.800 7.800z"/>',
  close: '<path d="M5.500 5.500l9 9M14.500 5.500l-9 9"/>',
  back: '<path d="M12 4.500L6.500 10l5.500 5.500"/>',
  star: '<path d="M10 3.500l2 4.300 4.700.500-3.500 3.200 1 4.600L10 13.700l-4.200 2.400 1-4.600L3.300 8.300 8 7.800z"/>',
  mic: '<rect x="7.500" y="3" width="5" height="8.500" rx="2.500"/><path d="M4.500 9.500a5.500 5.500 0 0 0 11 0M10 15v2.500M7.500 17.500h5"/>',
  note: '<path d="M8 14.5V5l8-1.5v9"/><circle cx="6" cy="14.5" r="2"/><circle cx="14" cy="12.5" r="2"/>',
  loop: '<path d="M5 10V8.500a2.500 2.500 0 0 1 2.500-2.500H15M12.500 3.500L15 6l-2.500 2.500M15 10v1.500a2.500 2.500 0 0 1-2.500 2.500H5M7.500 16.500L5 14l2.500-2.500"/>',
  tline: '<path d="M3 5.500h14M3 9h6v5H3zM11 9h6v5h-6z"/>',
  find: '<circle cx="9" cy="9" r="4.800"/><path d="M12.600 12.600l3.900 3.900"/>',
  ok: '<path d="M4.5 10.5l3.7 3.7 7.3-8"/>',
  pen: '<path d="M4 16l.8-3.4L13.2 4.200l2.600 2.600L7.400 15.200zM11.500 6l2.600 2.600"/>',
  play: '<path d="M7 4.5v11l9-5.5z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M6 4.5h3v11H6zM11.5 4.5h3v11h-3z" fill="currentColor" stroke="none"/>',
  prev: '<path d="M14.5 5v10L7 10zM5.5 5v10"/>',
  next: '<path d="M5.5 5v10l7.5-5zM14.5 5v10"/>',
  wrap: '<path d="M3.500 5h13M3.500 9.500H14a2.750 2.750 0 0 1 0 5.500h-3M12.800 13L11 15l1.800 2M3.500 14.500H7"/>',
  undo: '<path d="M7.5 4.5L4 8l3.5 3.5M4 8h7.5a4 4 0 0 1 0 8H8"/>',
  redo: '<path d="M12.5 4.5L16 8l-3.5 3.5M16 8H8.5a4 4 0 0 0 0 8H12"/>',
  split: '<path d="M10 3v14M7 6.5H3.5v7H7M13 6.5h3.5v7H13"/>',
  join: '<path d="M3 6.5h5v7H3zM17 6.5h-5v7h5zM8 10h4"/>',
  add: '<path d="M10 4.5v11M4.5 10h11"/>',
  del: '<path d="M4 6h12M8 6V4h4v2M5.5 6l.8 10h7.4l.8-10M8.5 9v4.5M11.5 9v4.5"/>',
  wand: '<path d="M4 16l8-8M13.5 3.5v3M15 5h-3M16 9.5v2M17 10.5h-2M8 3.5v2M9 4.5H7"/>',
  opt: '<path d="M4 6.5h7M15 6.5h1M4 13.5h1M9 13.5h7"/><circle cx="13" cy="6.5" r="1.8"/><circle cx="7" cy="13.5" r="1.8"/>',
  clip: '<path d="M5 4v12M15 4v12M5 7h10M5 13h10"/>',
  focus: '<path d="M4 7V4h3M13 4h3v3M16 13v3h-3M7 16H4v-3M7.5 10h5"/>',
  fit: '<path d="M3 10h14M6 7l-3 3 3 3M14 7l3 3-3 3"/>',
  full: '<path d="M4 7.5V4h3.5M12.5 4H16v3.5M16 12.5V16h-3.5M7.5 16H4v-3.5"/>',
  vol: '<path d="M4 8v4h2.5L10 15V5L6.5 8zM12.5 7.5a3.5 3.5 0 0 1 0 5M14.5 5.5a6.4 6.4 0 0 1 0 9"/>',
  mute: '<path d="M4 8v4h2.5L10 15V5L6.5 8zM13 8l4 4M17 8l-4 4"/>',
  magnet: '<path d="M5 4v6a5 5 0 0 0 10 0V4h-3.200v6a1.800 1.800 0 0 1-3.600 0V4zM5 7h3.200M11.800 7H15"/>',
  chain:
    '<path d="M8.500 11.500l3-3M9 6.500l1.700-1.700a3 3 0 0 1 4.300 4.300L13.300 10.800M11 13.500l-1.700 1.700a3 3 0 0 1-4.300-4.300L6.700 9.200"/>',
  follow: '<path d="M6 3.500v13M9.500 10H16M13.500 7l3 3-3 3"/>',
  out: '<path d="M5 10h10"/>',
  in: '<path d="M10 5v10M5 10h10"/>',
  tap: '<rect x="3" y="8" width="14" height="6" rx="1.5"/><path d="M7 11h6"/>',
  ear: '<path d="M4 10v0M7 7v6M10 4.5v11M13 7v6M16 10v0"/>',
  redo1: '<path d="M15.5 8A6 6 0 1 0 16 11M15.5 4v4h-4"/>'
};
/* label 为空时只显示图标，名字放进提示和朗读标签 */
function setIcon(b, name, label, only = true) {
  b.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINES_[name]}</svg>`;
  if (only) {
    b.setAttribute('aria-label', label);
    if (!b.title) b.title = label;
  } else b.append(label);
}
for (const b of document.querySelectorAll('[data-i]')) {
  const only = b.hasAttribute('data-only'),
    t = b.textContent.trim();
  /* 图标在字后面的，比如下拉的小箭头 */
  if (b.hasAttribute('data-end')) {
    const x = [...b.childNodes];
    setIcon(b, b.dataset.i, '', false);
    b.prepend(...x);
    continue;
  }
  if (only && b.title && !b.title.startsWith(t)) b.title = t + '：' + b.title;
  setIcon(b, b.dataset.i, t, only);
}
skinBtn();
