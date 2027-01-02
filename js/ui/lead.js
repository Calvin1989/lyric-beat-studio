/* 左边“风格”里的“这首歌的主角”：从头到尾都在画面上的那一样，连同反复出现的几样道具。能换一个，也能不要 */
function setLead(v) {
  if (busy || S.hero === v) return;
  melt(180);
  S.hero = v;
  after();
  tidyMedia();
  showOff();
}
function leadGrid(on) {
  $('leadP').hidden = !on;
  press($('leadGo'), on);
  if (!on) return;
  const ids_ = [...S.mine.filter(id => MEDIA[id]), ...THINGS.map(r => r[0]).filter(canLead).map(id => `c:${id}:${leadN(id, S.seed)}`)];
  $('leadG').replaceChildren(
    ...ids_.map(id => {
      const b = mk('button', 'quiet'),
        n = pickOf(id) ? THING[pickOf(id).id].n : '自己的照片';
      b.title = n;
      b.setAttribute('aria-label', n);
      b.append(cutCell(id, 36));
      press(b, !!world.hero && (pickOf(id)?.id || id) === world.hero.id);
      b.onclick = () => setLead(id);
      return b;
    })
  );
}
$('leadGo').onclick = () => leadGrid($('leadP').hidden);
$('leadAuto').onclick = () => setLead('');
$('leadNo').onclick = () => setLead('none');
function leadForm() {
  if (!looksOn()) return;
  const h = world.hero,
    m = h && markOf(h);
  $('leadC').replaceChildren(...(m ? [cutCell(m.id, 48)] : []));
  $('leadN').textContent = m ? m.n : '没有主角';
  $('leadT').textContent = m ? (S.hero ? '从头到尾都在画面上。' : '按歌词挑的，从头到尾都在画面上。') : '每一句各贴各的。';
  $('leadAuto').hidden = !S.hero;
  $('leadNo').hidden = !h;
  if (!$('leadP').hidden) leadGrid(true);
}
/* 在画面上点了它：翻到这里来换 */
function seeLead() {
  openSide('looks');
  leadForm();
  leadGrid(true);
  $('leadB').scrollIntoView({ block: 'start' });
}
bus.on('step side edited refresh', leadForm);
