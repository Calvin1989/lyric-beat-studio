/* “歌曲和歌词”那一页的“在网上找歌词”。找到的先填进歌词框，看过没问题再点“开始” */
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
/* 找到的一份份列出来，点一份填进歌词框 */
function netList(L) {
  $('netL').replaceChildren(
    ...L.map(x => {
      const b = mk('button', 'lrow'),
        t = mk('span', '', x.n);
      t.append(mk('small', '', x.by));
      b.append(t, mk('small', '', `${x.len == null ? '' : fmt(x.len) + '，'}${x.fits ? '带时间' : '只用文字'}`));
      b.onclick = () => {
        auto = null;
        $('lyr').value = x.text;
        $('lyr').dispatchEvent(new Event('input'));
        netShow(false);
        say(`填好了“${x.n}”的歌词，看一眼对不对，再点“${$('go').textContent}”。`, 1);
      };
      return b;
    })
  );
}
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
      : '没有找到。只写歌名再试一次，或者把歌词粘贴到下面。';
  netList(L || []);
}
$('netGo').onclick = netFind;
onEnter('netQ', netFind);
/* 换了歌，上一首的结果就收起来 */
bus.on('song', () => {
  netClear();
  auto = null;
  $('netQ').value = '';
  netShow(false);
});
/* 刚放进一首没有歌词的歌，就按歌名自动找。长短、歌名都对得上的直接填好，人看一眼再点“就用这份”；
   拿不准的列出来让人挑。不想这样的，点“以后不自动找” */
const NO_AUTO = 'lyric-no-find';
let auto = null; /* { st 走到哪一步：find 正在找，hit 填好了，none 没找到，fail 没连上，L 对得上的几份, k 现在是第几份, was 原来的歌名歌手, named 歌名是文件里写好的 } */
function autoForm() {
  const A = auto,
    x = A?.L?.[A.k];
  $('autoF').hidden = !A;
  $('autoOn').hidden = !mem(NO_AUTO);
  if (!A) return;
  const n = `《${x ? bareName(x) : A.was[0]}》`;
  $('autoF').dataset.st = A.st;
  $('autoT').textContent = { find: `正在找${n}的歌词……`, hit: `找到了${n}的歌词，是这首吗？`, none: `没找到${n}的歌词`, fail: '没连上歌词库，没能自动找歌词' }[A.st];
  $('autoS').textContent = x
    ? [x.by, x.len && fmt(x.len), x.fits ? '每句的时间都有' : '没有时间，会听一遍来对'].filter(Boolean).join('，')
    : { none: '改一下歌名再找，或者自己贴，也可以让它听一遍写出来。', fail: '可能是网络不通。可以再试，也可以把歌词贴进来，不影响做视频。' }[A.st] || '';
  $('autoNext').hidden = !x || A.L.length < 2;
  $('autoNo').hidden = A.st === 'find';
  $('autoNo').textContent = x ? '不是这首' : A.st === 'fail' ? '再试一次' : '改歌名再找';
}
function autoFill(k) {
  const x = auto.L[k];
  auto.k = k;
  /* 文件里没写歌名的，顺便把歌名歌手也改对 */
  if (!auto.named) [S.ttl, S.sub] = [bareName(x), x.by || auto.was[1]];
  $('lyr').value = x.text;
  $('lyr').dispatchEvent(new Event('input'));
}
async function autoFind(named) {
  const me = netNo,
    [ttl, sub] = [S.ttl, S.sub];
  if (mem(NO_AUTO) || noName(ttl)) return;
  auto = { st: 'find', was: [ttl, sub], named };
  songForm();
  let L = null;
  try {
    L = await findLyrics(`${ttl} ${sub}`.trim(), songLen());
    /* 歌手写得太花，连着搜不到的，只拿歌名再找一次 */
    if (!L.length && sub) L = await findLyrics(ttl, songLen());
  } catch (e) {
    console.warn(e);
  }
  if (me !== netNo || !auto) return;
  /* 等的时候人已经自己贴了，或者点了听写，就不插手 */
  if ($('lyr').value.trim() || writing || page !== 'song') {
    auto = null;
    songForm();
    return;
  }
  const A = (L || []).filter(x => sameSong(x, ttl, sub));
  if (!L) auto.st = 'fail';
  else if (A.length) {
    Object.assign(auto, { st: 'hit', L: A });
    autoFill(0);
  } else if (L.length) {
    auto = null;
    netShow(true);
    $('netQ').value = `${ttl} ${sub}`.trim();
    $('netN').textContent = `有几份像的，点一份看看。你的歌长 ${fmt(songLen())}，长短越接近的排得越靠前。`;
    netList(L);
  } else auto.st = 'none';
  songForm();
}
$('autoNext').onclick = () => autoFill((auto.k + 1) % auto.L.length);
$('autoNo').onclick = () => {
  if (auto.st === 'fail') {
    autoFind(auto.named);
    return;
  }
  const hit = auto.st === 'hit';
  if (hit) {
    [S.ttl, S.sub] = auto.was;
    $('lyr').value = '';
    $('lyr').dispatchEvent(new Event('input'));
  }
  auto = null;
  netShow(true);
  $('netQ').value = `${S.ttl} ${S.sub}`.trim();
  songForm();
  $('netQ').select();
};
$('autoOff').onclick = () => {
  mem(NO_AUTO, '1');
  if (auto.st !== 'hit') auto = null;
  songForm();
  say('好，以后不自动找了。要用的时候点“在网上找歌词”。');
};
$('autoOn').onclick = () => {
  mem(NO_AUTO, null);
  songForm();
  say('好，下次放进歌就自动找。');
};
