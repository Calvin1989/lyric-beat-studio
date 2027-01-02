/* 画面上面的一条：后台在做什么、哪里要人看一眼。一次只说一件，最要紧的先说，关掉就不再提。
   歌词还没有时间的，画面本来就是空的，进度直接写在画面中间 */
const tipOff = new Set(); /* 哪首歌的哪几样关掉了 */
let doing = ['', 0] /* 正在做的事 [写什么, 到几成] */,
  estMB = 0; /* 按人声对准要先下载多大的模型。查一下要等一会儿，查到了再写上去 */
async function estAsk() {
  const n = await modelMB(langsOf()).catch(() => 0);
  if (n === estMB) return;
  estMB = n;
  tipForm();
}
function jobStop() {
  tuneStop();
  cancelRun();
  stopVocals();
  job('');
  refreshState();
  say('已取消。');
}
/* 现在该说哪一件 { k 哪一类, t 写什么, a、b 两个按钮, v 进度 } */
function tipNow() {
  if (!S.lines.length || tap) return null;
  if (S.demo) return { k: 'demo', t: '这是示例，点一种风格，看看同一首歌换个样子。', a: ['用我的歌做一个', () => $('pickSong').click()] };
  if (doing[0]) return { k: 'job', t: doing[0] + (tuning ? '，不用等它' : ''), b: ['取消', jobStop], v: doing[1] };
  if (working) return null;
  const un = S.lines.filter(x => x.t == null).length,
    M = missNow();
  if (un && !canHear()) return { k: 'un', t: '自动识别只会中文和英文。放一遍歌，唱到哪句按一下空格。', a: ['开始打点', () => beginTap(false)] };
  if (un)
    return {
      k: 'un',
      t: `还有 ${un} 句没有时间。`,
      a:
        un < S.lines.length
          ? ['自动补上', () => autoAlign(null, new Set(S.lines.flatMap((x, i) => (x.t == null ? [i] : []))))]
          : ['自动对时间', () => autoAlign()],
      b: [
        '跟唱打点',
        () => {
          setSel(S.lines.findIndex(x => x.t == null));
          beginTap(false);
        }
      ]
    };
  return [
    M.length && { k: 'miss', t: M.length > 1 ? `有 ${M.length} 处在唱，但没有歌词。` : `${missText(M[0])} 在唱，但没有歌词。`, a: ['看看补什么', () => openMiss()] },
    bad.size && !onlyBad && { k: 'bad', t: `${bad.size} 句可能要改一下。`, a: ['去看看', () => nextBad()] },
    !tuning && canHear() && estimatedIn(S.clip) && { k: 'est', t: `每个字的时间是估的，听一遍更准${estMB ? `（先下载 ${estMB} MB）` : ''}`, a: ['按人声对准', () => autoAlign()] },
    whole && S.seg && { k: 'seg', t: `现在做的是其中 ${Math.round(dur)} 秒。`, a: ['做成整首', () => (go('song'), $('partS').lastElementChild.click())] }
  ].find(x => x && !tipOff.has(songKey + x.k));
}
function tipForm() {
  const wait = onEdit() && working && !show.length,
    x = onEdit() && !wait ? tipNow() : null;
  if (wait && $('wait').hidden) $('waitC').hidden = true;
  $('wait').hidden = !wait;
  $('waitT').textContent = doing[0] || '大约一两分钟';
  $('waitP').value = doing[1];
  $('tip').hidden = !x;
  if (!x) return;
  if (x.k === 'est') estAsk();
  $('tip').className = x.k;
  $('tipT').textContent = x.t;
  $('tipP').hidden = x.v == null;
  $('tipP').value = x.v || 0;
  for (const [id, q] of [
    ['tipA', x.a],
    ['tipB', x.b]
  ]) {
    $(id).hidden = !q;
    if (q) [$(id).textContent, $(id).onclick] = q;
  }
  $('tipX').hidden = ['job', 'un', 'demo'].includes(x.k);
  $('tipX').onclick = () => {
    tipOff.add(songKey + x.k);
    tipForm();
  };
}
/* 等的时候，中间先摆一张选中的风格 */
function waitArt(c) {
  const d = $('waitC');
  d.hidden = false;
  d.width = c.width;
  d.height = c.height;
  d.getContext('2d').drawImage(c, 0, 0);
}
$('waitX').onclick = jobStop;
bus.on('job', (s, v) => {
  doing = [s && jobText(s, v), v || 0];
  tipForm();
});
bus.on('step state bad edited refresh range', tipForm);
