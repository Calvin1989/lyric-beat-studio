/* 顶上的项目菜单：起名、复制、新建、打开、保存 */
/* 会换掉当前内容的操作：先把手上的收进“我的项目”，收好了直接换；浏览器存不下才问 */
let onNew = null;
async function confirmNew(title_, go, fn) {
  await leaveDemo();
  const typed = !!$('lyr').value.trim(),
    mine = !S.demo && buf && (S.lines.length || draftOf());
  if (mine && (await park())) {
    fn();
    say('刚才那首收进了“我的项目”。', 1);
    return;
  }
  if (!mine && !dirty() && !typed) {
    fn();
    return;
  }
  $('nT').textContent = title_;
  $('newGo').textContent = go;
  onNew = fn;
  $('dNew').showModal();
}
const askOpen = f => confirmNew('打开另一个项目？', '打开并替换', () => openProject(f));
$('newBtn').onclick = () => {
  $('mPrj').hidePopover();
  if (busy) return;
  confirmNew('新建项目？', '清空并新建', () => {
    fresh();
    $('lyr').value = '';
    go('home');
  });
};
$('newGo').onclick = () => {
  $('dNew').close();
  const f = onNew;
  onNew = null;
  f && f();
};
$('nSave').onclick = async () => {
  $('dNew').close();
  await saveProject();
};
$('prjSave').onclick = () => {
  $('mPrj').hidePopover();
  saveProject();
};
$('prjOpen').onclick = () => {
  $('mPrj').hidePopover();
  $('fPrj').click();
};
$('fPrj').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) askOpen(f);
};
/* 名字：不填就用歌名 */
function nameForm() {
  $('prjLyr').lastChild.textContent = S.seg ? `现在只做 ${fmt(S.seg.a)}–${fmt(S.seg.b)} 这一段。换一段、补成整首、换歌` : '换歌、补歌词、只做一段';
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
$('prjT').onkeydown = e => {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); /* 不拦住的话，焦点回到按钮上又会把菜单打开 */
  $('mPrj').hidePopover();
};
bus.on('state edited history refresh', nameForm);
$('prjLyr').onclick = () => {
  $('mPrj').hidePopover();
  go('home');
};
$('cpyBtn').onclick = async () => {
  $('mPrj').hidePopover();
  if (busy) return;
  if (working) {
    say('正在听歌，等它听完再复制。');
    return;
  }
  const was = nameOf(S);
  say(
    (await copyProject())
      ? `“${was}”收进了“我的项目”，现在改的是“${S.name}”。`
      : '浏览器的空间不够，没有复制成功。可以先“保存成文件”。',
    1
  );
};
