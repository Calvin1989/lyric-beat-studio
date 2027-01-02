/* 把做好的文件交给人。网页看不到下载有没有真的完成，所以只说开始了 */
function saveFile(n, d) {
  const a = document.createElement('a'),
    u = URL.createObjectURL(d instanceof Blob ? d : new Blob([d], { type: 'text/plain' }));
  a.href = u;
  a.download = n;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
  return '已开始下载，存到浏览器的下载文件夹。';
}
