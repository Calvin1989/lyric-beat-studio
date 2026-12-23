/* 在线版：把页面和识别模型存进浏览器，第二次打开不用再下载，断网也能用。真正存取的是根目录的 sw.js。
   直接双击 index.html 打开时，文件本来就在电脑上，用不着；在 claude.ai 里打开时也不启用 */
const canKeep = !hosted && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
if (canKeep) {
  const l = document.createElement('link');
  l.rel = 'manifest';
  l.href = 'manifest.webmanifest';
  document.head.append(l);
  navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));
}
/* 识别模型是不是已经在手边了 */
async function modelKept(file) {
  if (!canKeep) return true;
  try {
    return !!(await caches.match(file));
  } catch (e) {
    return false;
  }
}
/* 请浏览器空间不够时别先清掉我们存的歌和模型 */
const holdOn = () => navigator.storage?.persist?.().catch(() => {});
