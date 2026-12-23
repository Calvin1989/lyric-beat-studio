/* 把做好的文件交给人：本地打开时直接下载，在 claude.ai 里打开时走它的保存功能 */
let dl = null;
const hosted = !!window.claude;
if (hosted)
  Promise.resolve(window.claude.use?.('downloads'))
    .then(d => (dl = d || null))
    .catch(() => {});
async function saveFile(n, d) {
  if (!hosted) {
    const a = document.createElement('a'),
      u = URL.createObjectURL(d instanceof Blob ? d : new Blob([d], { type: 'text/plain' }));
    a.href = u;
    a.download = n;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
    /* 网页看不到下载有没有真的完成，所以只说开始了 */
    return '已开始下载，存到浏览器的下载文件夹。';
  }
  if (!dl) return '这个窗口不能保存文件，请在 claude.ai 里打开，或使用电脑上的本地版。';
  try {
    await dl.save({ filename: n, data: d });
    return '已保存。';
  } catch (e) {
    return e.code === 'declined' ? '没有保存，需要时可以再点一次。' : '保存没有成功，请再试一次。';
  }
}
