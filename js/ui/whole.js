/* 成片页自己的事：顶上那条提醒，点画面播放、暂停。提醒一次只说一件最要紧的 */
function todoForm() {
  const un = S.lines.length - show.length,
    wk = weakLines().length,
    b = $('todo');
  b.hidden = !ready() || S.demo || working || !['film', 'look', 'photo'].includes(page) || !(un || wk);
  b.firstChild.textContent = un ? `有 ${un} 句没有时间，不会显示` : `有 ${wk} 句没听清`;
  b.lastChild.textContent = un ? '去补上' : '去听一下';
}
bus.on('state step edited', todoForm);
$('todo').onclick = () => {
  const i = S.lines.findIndex(x => x.t == null || x.weak);
  go('lyrics');
  if (i < 0) return;
  select(i);
  hearLine();
};
cv.onclick = () => onWork() && !tap && !busy && $('play').click();
