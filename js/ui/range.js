/* 导出多长：整首歌，或者从哪一句到哪一句。黄色的那一段在播放条上，也能直接拖 */
let useClip = false,
  clen = 0; /* 用的是自动选的哪一档；自己动过就是 0，哪一档都不亮 */
/* 导出这里的时间一律写到百分之一秒，加减对得上 */
const exact = t => fmt(t + 0.0001) + '.' + pad(Math.floor(((t + 0.0001) % 1) * 100));
const range = () => (useClip && S.clip ? [S.clip.a, S.clip.b] : [0, dur]);
let optKey = '';
function rangeForm() {
  press($('rgAll'), !useClip);
  press($('rgClip'), useClip);
  $('rgAll').textContent = `${S.seg ? '整段' : '整首歌'} ${fmt(dur)}`;
  $('clipF').hidden = !useClip;
  for (const b of $('clen').children) press(b, +b.dataset.v === clen);
  if (!useClip || !S.clip || !show.length) return;
  const k = JSON.stringify(show.map(s => [fmt(s.t), S.lines[s.i].text]));
  if (k !== optKey) {
    optKey = k;
    for (const id of ['cFrom', 'cTo']) $(id).replaceChildren(...lineOpts());
  }
  const [i, j] = clipLines(S.clip);
  $('cFrom').value = i;
  $('cTo').value = j;
  [...$('cTo').options].forEach((o, n) => (o.disabled = n < i));
  $('clipLen').textContent = `${exact(S.clip.a)} – ${exact(S.clip.b)}，共 ${(S.clip.b - S.clip.a).toFixed(2)} 秒`;
}
/* 换了范围：记下来，预览跳到开头，之前导好的那份作废 */
function setRange(c) {
  stop();
  useClip = !!c;
  S.clip = c;
  commit();
  if (c) seek(Math.min(c.b, c.a + 1.5));
  bus.emit('range');
}
$('rgAll').onclick = () => setRange(null);
$('rgClip').onclick = () => {
  if (useClip) return;
  clen = 30;
  setRange(pickClip(clen));
};
$('cFrom').onchange = e => {
  const i = +e.target.value;
  clen = 0;
  setRange(clipOf(i, Math.max(i, +$('cTo').value)));
};
$('cTo').onchange = e => {
  const j = +e.target.value;
  clen = 0;
  setRange(clipOf(Math.min(j, +$('cFrom').value), j));
};
for (const b of $('clen').children)
  b.onclick = () => {
    clen = +b.dataset.v;
    setRange(pickClip(clen));
  };
$('cHear').onclick = () => (playing ? stop() : S.clip && start(S.clip.a, S.clip.b, S.clip.a));
bus.on('play', () => setIcon($('cHear'), playing ? 'pause' : 'play', playing ? '停下' : '听这一段', false));
bus.on('clip', () => (clen = 0));
bus.on('step refresh', () => (useClip = !!S.clip));
bus.on('step clip range refresh', () => page === 'export' && rangeForm());

/* 成片里的短视频挑选器。试听不改项目，点生成时才写入新版本。 */
let sampleOriginTime = 0, sampleLen = 30;
const chosenPart = () => clipOf(+$('partFirst').value, +$('partLast').value);
function sampleInfo() {
  stop();
  const i = +$('partFirst').value, c = chosenPart();
  for (const o of $('partLast').options) o.disabled = +o.value < i || show[o.value].t >= dur;
  $('partInfo').textContent = exact(c.a) + ' – ' + exact(c.b) + ' · ' + (c.b - c.a).toFixed(1) + ' 秒';
  $('partYes').disabled = $('partListen').disabled = c.b <= c.a;
  for (const b of $('partChoices').children) press(b, +b.dataset.i === i);
}
function sampleFrom(i) {
  $('partFirst').value = i;
  $('partLast').value = lastInClip(i, sampleLen);
  sampleInfo();
}
function sampleOptions(first) {
  for (const b of $('partSizes').children) press(b, +b.dataset.v === sampleLen);
  const choices = clipStarts(sampleOriginTime, sampleLen);
  $('partChoices').replaceChildren(...choices.map(({i, title}) => {
    const b = mk('button', '', title + ' · ' + fmt(show[i].t));
    b.dataset.i = i;
    b.append(mk('small', '', S.lines[show[i].i].text));
    b.onclick = () => { sampleFrom(i); $('partListen').click(); };
    return b;
  }));
  sampleFrom(first ?? choices[0]?.i ?? 0);
}
$('pickPart').onclick = () => {
  if (!ready() || working || busy) return;
  if (S.outs.length >= 12) return say('已有 12 个版本，请先在导出页删除不用的版本。');
  stop();
  sampleOriginTime = now();
  for (const id of ['partFirst', 'partLast']) $(id).replaceChildren(...lineOpts());
  for (const o of $('partFirst').options) o.disabled = show[o.value].t >= dur;
  sampleOptions();
  $('dPart').showModal();
};
for (const b of $('partSizes').children) b.onclick = () => {
  sampleLen = +b.dataset.v;
  sampleOptions(+$('partFirst').value);
};
$('partFirst').onchange = e => sampleFrom(+e.target.value);
$('partLast').onchange = sampleInfo;
$('partListen').onclick = () => {
  const c = chosenPart();
  if (playing) stop();
  else start(c.a, c.b, c.a, true);
};
$('partNo').onclick = () => $('dPart').close();
$('dPart').onclose = () => { stop(); seek(sampleOriginTime); };
$('partYes').onclick = () => {
  const c = chosenPart();
  stop();
  sampleOriginTime = c.a;
  $('dPart').close();
  makeVersion('v', c, '');
  say('已新建竖屏片段。可在导出页微调范围和淡入淡出。');
};
function listenForm() {
  $('partListen').textContent = playing ? '停止' : '循环试听';
  $('listenPart').hidden = !S.clip;
  if (S.clip) $('listenPart').textContent = playing ? '停止播放' : '试听片段 · ' + fmt(S.clip.a) + ' – ' + fmt(S.clip.b);
}
$('listenPart').onclick = () => playing ? stop() : S.clip && start(S.clip.a, S.clip.b, S.clip.a);
bus.on('play step refresh range side', listenForm);
