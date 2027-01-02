/* “歌曲和歌词”那一页：新建时在这里放歌、贴歌词，以后换歌、改整篇歌词、换一段也在这里 */
let zhAs = '' /* 中文行算什么。还没点“开始”，只记在这里 */,
  opening = false; /* 正在换上一首歌，这一会儿还不能点“开始” */
/* 页面上填的和现在用着的，是不是一个字没变 */
const sameWords = () => S.lines.length > 0 && $('lyr').value.trim() === lyricText().trim() && !missedLines() && zhAs === S.zhAs;
const keepDraft = () => {
  const t = $('lyr').value;
  if (!S.demo) putDraft(t.trim() && t.trim() !== lyricText().trim() ? t : '');
};
function songForm() {
  if (page !== 'song') return;
  const has = !!buf,
    t = $('lyr').value.trim(),
    old = has && S.lines.length > 0;
  autoForm();
  partForm();
  const P = partNow(),
    move = old && !sameCut(part, S.seg),
    same = old && sameWords() && !move;
  $('stT').textContent = old ? '歌曲和歌词' : '新建项目';
  $('songX').textContent = old ? '返回' : '取消';
  $('songPick').hidden = has;
  $('songQ').textContent = S.file ? `没有找到“${S.file}”，请重新选一次` : '也可以直接拖进来';
  $('songF').hidden = !has;
  if (has) {
    $('songN').textContent = S.ttl || S.file;
    $('songL').textContent = [S.sub, fmt(songLen())].filter(Boolean).join('，');
  }
  $('styN').textContent = !old && wantStyle ? `会做成“${styleBy(wantStyle).n}”，之后随时能换。` : '';
  /* 没有歌词的，听一遍写出来。写过草稿的也能换一种语言重来 */
  $('scrF').hidden = !has || (!!t && !S.draft && !writing);
  $('scrA').hidden = writing;
  $('scrA').firstElementChild.textContent = S.draft ? '重新听写' : '没有歌词也行，唱的是';
  $('scrGo').hidden = !t;
  $('scrJ').hidden = !writing;
  $('scrN').textContent = scrLang() === 'zh' ? '写出来的是草稿，会有错字，下一步边听边改。' : '英文听写很不准，常常整句都错。找得到歌词的话，贴进来要好得多。';
  $('scrN').classList.toggle('warn', scrLang() !== 'zh');
  $('scrGo').disabled = opening || working;
  for (const b of $('scrL').children) press(b, b.dataset.v === scrLang());
  $('go').disabled = opening || writing || !has || typeof P === 'string' || (!t && (old || working));
  $('go').textContent = !t && !old ? '听一遍，写出歌词' : same ? '继续' : move ? (part ? '换成这一段' : '改成整首歌') : old ? '更新歌词' : '开始制作';
  /* 读到几句、有没有时间，点之前就让人知道 */
  const L = has && t && !same ? parse(t, zhAs) : [],
    n = L.filter(x => x.t != null).length;
  $('lyrN').textContent = !L.length ? '' : !n ? `读到 ${L.length} 句` : `读到 ${L.length} 句，${n < L.length ? `${n} 句` : ''}自带时间`;
  /* 要听歌才用得着模型：没有歌词的要听写，有歌词没时间的要对时间 */
  needForm(!has || writing || same || opening ? '' : !t ? scrLang() : canHear(L) && !L.some(x => x.wt) ? langsOf(L) : '', L.some(x => x.t != null));
  $('filmF').hidden = !S.film || old;
  $('draftNo').hidden = !(old && !!draftOf());
  /* 一句英文一句中文的歌词，中文是译文还是也要唱，让人看一眼 */
  const as = has ? zhAsNow($('lyr').value, zhAs) : '';
  const multi = multiCue(t);
  $('multiRows').hidden = !multi;
  $('rowKind').value = ['body','translation'].includes(zhAs) ? zhAs : '';
  $('zhAsF').hidden = multi || !as;
  for (const b of $('zhAs').children) press(b, b.dataset.v === as);
}
/* 第一次用要下载模型，点之前就说清楚有多大 */
let needNo = 0;
async function needForm(langs, later_) {
  const me = ++needNo,
    n = langs ? await modelMB(langs) : 0;
  if (me === needNo) $('needN').textContent = !n
      ? ''
      : !later_
        ? `第一次用要下载 ${n} MB 的识别模型，只下一次`
        : touchy.matches
          ? ''
          : `马上能看。后台会下载 ${n} MB 的识别模型，把每个字对准，只下一次`;
}
const multiCue = t => /-->[^\n]*\n[^\n]+\n[^\s]/.test(t.replace(/\r/g,''));
$('rowKind').onchange = e => {
  zhAs = e.target.value;
  songForm();
};
for (const b of $('zhAs').children)
  b.onclick = () => {
    zhAs = b.dataset.v;
    songForm();
  };
/* 唱的是哪种语言。没选过就看歌名、歌手 */
let writing = false,
  writeNo = 0,
  scrPick = '';
const scrLang = () => scrPick || (!cjn(S.ttl + S.sub) && lat(S.ttl) > 3 && lat(S.sub) > 1 ? 'en' : 'zh');
for (const b of $('scrL').children)
  b.onclick = () => {
    scrPick = b.dataset.v;
    songForm();
  };
$('scrGo').onclick = async () => {
  if (writing || !buf) return;
  const P = part ? { ...part } : null;
  partStop();
  const me = ++writeNo;
  writing = true;
  $('goNote').textContent = '';
  songForm();
  let n = null;
  try {
    n = await writeDown(scrLang(), P, wantStyle);
    if (n === 0) say('几乎没听到人声，写不出歌词。可能是伴奏、纯音乐，或者选错了语言。有歌词的话直接贴上来。', 1);
  } catch (e) {
    failed(e);
  }
  if (me !== writeNo) return;
  writing = false;
  songForm();
  if (n && page === 'song') go('proof');
};
/* 取消：听到一半的先停在原地，再点一次接着听 */
const writeStop = () => {
  if (!writing) return;
  writeNo++;
  writing = false;
};
$('scrJ').lastElementChild.onclick = () => {
  writeStop();
  jobStop();
};
bus.on('job', (s, v) => {
  if (!s) return;
  $('scrJ').children[0].value = v;
  $('scrJ').children[1].textContent = jobText(s, v);
});
bus.on('state', songForm);
bus.on('step', p => {
  if (p !== 'song') return;
  const d = draftOf(),
    m = d ? 0 : missedLines();
  $('lyr').value = d || lyricText();
  zhAs = S.zhAs;
  partOpen();
  $('goNote').textContent =
    d && S.lines.length ? '这是上次改了、还没更新的歌词。' : m ? `有 ${m} 行没写时间，以前漏掉了。点“更新歌词”补上。` : '';
  songForm();
});
/* 放上一首读好的歌。lyr 是一起拖进来的歌词 */
async function openSong(d, lyr, pics = []) {
  writeStop();
  /* 歌还没选、先贴好的歌词要留着；换歌时上一首的歌词不留 */
  const typed = page === 'song' && !buf ? $('lyr').value : '';
  if (page !== 'song') go('song');
  $('lyr').value = typed;
  /* 歌还在分析的这几秒里，人可能已经把歌词贴进来了，读完歌不能盖掉 */
  opening = true;
  songForm();
  const r = await loadSong(d);
  opening = false;
  if (!r) {
    songForm();
    return;
  }
  zhAs = S.zhAs;
  scrPick = '';
  partOpen(!r.again && !S.lines.length);
  if (!r.again && S.film && $('film').checked) setRatio(filmRatio());
  queuePics(pics);
  if (r.again) {
    go('edit');
    say('接着上次的进度，时间点都还在。');
    return;
  }
  const put = page === 'song' ? $('lyr').value : typed;
  $('lyr').value = lyr || (put.trim() ? put : r.lyrics);
  S.text = '';
  keepDraft();
  songForm();
  if (!$('lyr').value.trim()) autoFind(r.named);
  if (lyr && multiCue(lyr)) say('读到多行字幕。请确认第二行是正文还是译文，再开始。');
  else if (lyr) begin();
  else
    say(
      pics.length ? '已暂存 ' + pics.length + ' 张照片，歌词对好后贴进画里。' : r.lyrics && !put.trim() ? '歌曲文件里带了歌词，已经填好。' : $('lyr').value.trim() || auto ? '' : '把歌词贴进来，或者让它听一遍写出来。',
      1
    );
}
function begin() {
  if (!buf) return;
  if (!$('lyr').value.trim()) {
    $('scrGo').click();
    return;
  }
  writeStop();
  mem(DRAFT, null);
  if (sameWords() && sameCut(part, S.seg)) go('edit');
  else putLyrics($('lyr').value);
}
/* 把一份歌词用到现在这首歌上。在这一页上还要看选的是整首还是哪一段 */
async function putLyrics(t) {
  const had = S.lines.length > 0,
    P = page === 'song' ? partNow() : { cut: S.seg },
    style = had ? '' : wantStyle;
  if (typeof P === 'string') return;
  partStop();
  let r;
  if (sameCut(P.cut, S.seg)) r = loadLyrics(t, $('film').checked, zhAs, style, P);
  else {
    say(P.cut ? '正在取出这一段……' : '正在换回整首歌……', 1);
    $('go').disabled = true;
    r = await loadPart(t, $('film').checked, zhAs, style, P.cut, P);
    if (!r) return;
    say('');
  }
  if (r === 'out' || r === 'none') {
    say(r === 'out' ? '这份歌词的时间，没有一句落在现在做的这一段里。' : '没有读到歌词，请检查一下。', 1);
    return;
  }
  if (!had) openNew();
  else go('edit');
  const un = S.lines.length - show.length,
    done = {
      fit: P.cut ? '换好了，歌词的时间已经跟着挪好。' : '改回整首歌了，做好的句子都在原来的位置。',
      grow: '补上了前后的歌词，做好的句子没有动。',
      all: `正在听${P.cut ? '新的这一段' : '整首歌'}，歌词的样子都留着。`,
      kept: '歌词更新了，每一句的时间都没有动。',
      moved: `${movedN} 句换成了歌词里写的新时间，其余的没有动。`,
      guess: '没改的句子都没有动。改过的标着“没听清”，点“跟唱打点”跟着点一遍就好。',
      timed: `读到 ${S.lines.length} 句，时间用的是歌词里写的${un ? `，其中 ${un} 句没写时间` : ''}。${had ? '想退回原来的歌词，点“撤销”。' : ''}`
    }[r];
  if (done) say(done);
  refreshState();
}
$('draftNo').onclick = () => {
  putDraft('');
  go('edit');
};
$('songPick').onclick = $('swap').onclick = () => $('fSong').click();
$('impLyr').onclick = () => $('fLyr').click();
/* 返回或者取消：做好的回编辑器；刚选了歌、还没放歌词的，就当没选过 */
$('songX').onclick = () => {
  if (buf && S.lines.length) go('edit');
  else {
    if (!S.lines.length && !draftOf() && !S.demo) fresh();
    go('home');
  }
};
$('go').onclick = begin;
$('lyr').oninput = () => {
  const t = asLrc($('lyr').value);
  if (t !== $('lyr').value) $('lyr').value = t;
  $('goNote').textContent = '';
  songForm();
  keepDraft();
};
