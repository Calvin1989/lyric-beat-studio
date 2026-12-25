/* 放歌那一页的“在网上找歌词”。找到的先填进歌词框，看过没问题再点“开始” */
let netNo = 0;
function netShow(on) {
  $('netF').hidden = !on;
  $('netBtn').setAttribute('aria-expanded', on);
}
function netClear() {
  netNo++;
  $('netL').replaceChildren();
  $('netN').textContent = '';
  $('netGo').disabled = false;
}
$('netBtn').onclick = () => {
  const on = $('netF').hidden;
  netShow(on);
  if (!on) return;
  if (!$('netQ').value) $('netQ').value = `${S.ttl} ${S.sub}`.replace(/[_\s]+/g, ' ').trim();
  $('netQ').focus();
};
async function netFind() {
  const q = $('netQ').value.trim();
  if (!q || !buf) return;
  netClear();
  const me = netNo;
  $('netGo').disabled = true;
  $('netN').textContent = '正在找……';
  let L = null;
  try {
    L = await findLyrics(q, songLen());
  } catch (e) {
    console.warn(e);
  }
  if (me !== netNo) return;
  $('netGo').disabled = false;
  $('netN').textContent = !L
    ? '没有连上歌词库，请检查网络，再试一次。'
    : L.length
      ? `你的歌长 ${fmt(songLen())}，长短越接近的排得越靠前。`
      : '没有找到。只写歌名再试一次，或者把歌词粘贴到上面。';
  for (const x of L || []) {
    const b = mk('button', 'lrow'),
      t = mk('span', '', x.n);
    t.append(mk('small', '', x.by));
    b.append(t, mk('small', '', `${x.len == null ? '' : fmt(x.len) + '，'}${x.fits ? '带时间' : '只用文字'}`));
    b.onclick = () => {
      const put = () => {
        $('lyr').value = x.text;
        $('lyr').dispatchEvent(new Event('input'));
        netShow(false);
        say(`填好了“${x.n}”的歌词，看一眼对不对，再点“${$('go').textContent}”。`, 1);
      };
      put();
    };
    $('netL').append(b);
  }
}
$('netGo').onclick = netFind;
$('netQ').onkeydown = e => {
  if (e.key === 'Enter' && !e.isComposing) netFind();
};
/* 换了歌，上一首的结果就收起来 */
bus.on('song', () => {
  netClear();
  $('netQ').value = '';
  netShow(false);
});
