/* 顶上项目名的菜单，只管手上这个项目：起名、复制、保存。还有打开项目文件 */
/* 要换到别的去：先把手上的收好，再换；浏览器存不下才问 */
let onLose = null;
function askLose(title_, text, go_, fn) {
  $('nT').textContent = title_;
  $('nP').textContent = text;
  $('newGo').textContent = go_;
  onLose = fn;
  $('dNew').showModal();
}
async function leaveFor(fn) {
  await leaveDemo();
  if (await park()) {
    await fn();
    return;
  }
  say('');
  askLose(
    `“${nameOf(S)}”留不下来`,
    `${buf ? '浏览器的空间不够。' : '它只有歌词，没有歌。'}接着做别的，它就没了。想留着的话，先保存成文件。`,
    '不要它了',
    fn
  );
}
$('newGo').onclick = () => {
  $('dNew').close();
  onLose();
};
$('nSave').onclick = () => {
  $('dNew').close();
  saveProject();
};
$('prjSave').onclick = () => {
  $('mPrj').hidePopover();
  saveProject();
};
$('prjOpen').onclick = () => $('fPrj').click();
onFiles('fPrj', ([f]) => leaveFor(() => openProject(f)));
/* 名字：不填就用歌名 */
function nameForm() {
  $('prjN').textContent = S.demo ? '示例' : S.file || S.lines.length ? nameOf(S) : '项目';
  if (document.activeElement !== $('prjT')) $('prjT').value = S.name;
  $('prjT').placeholder = nameOf({ ...S, name: '' });
  $('prjT').disabled = $('cpyBtn').disabled = S.demo || !buf || !S.lines.length;
}
$('prjT').oninput = e => {
  S.name = e.target.value.trim();
  nameForm();
};
$('prjT').onchange = () => commit();
onEnter('prjT', () => $('mPrj').hidePopover());
bus.on('state edited history refresh', nameForm);
$('prjLyr').onclick = () => go('song');
$('cpyBtn').onclick = async () => {
  $('mPrj').hidePopover();
  if (busy) return;
  if (working) {
    say('正在听歌，等它听完再复制。');
    return;
  }
  say((await copyProject()) ? `现在改的是“${S.name}”，原来的还在“我的项目”里。` : '浏览器的空间不够，没有复制成功。', 1);
};
