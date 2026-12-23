/* 识别和导出要好几分钟，这期间不让屏幕自己熄灭、电脑自己睡着。浏览器不支持就算了，不影响使用 */
let lock = null,
  asking = false;
async function stayAwake() {
  const want = busy || working;
  if (!want && lock) {
    const l = lock;
    lock = null;
    l.release().catch(() => {});
  }
  if (!want || lock || asking || !navigator.wakeLock || document.hidden) return;
  asking = true;
  try {
    lock = await navigator.wakeLock.request('screen');
    /* 切到别的标签页时浏览器会自动松开，切回来再要一次 */
    lock.addEventListener('release', () => (lock = null));
  } catch (e) {}
  asking = false;
  if (lock && !busy && !working) stayAwake();
}
bus.on('state', stayAwake);
document.addEventListener('visibilitychange', stayAwake);
