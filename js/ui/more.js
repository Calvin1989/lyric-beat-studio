/* “装饰”里的片头片尾、画面特效、小动画，“歌曲”里的节拍，右边的译文，还有选中的这一句的分段、副歌、谁唱 */
/* 译文 */
$('trOn').onchange = e => {
  melt();
  S.trOn = e.target.checked;
  after();
  showOff();
};
$('trS').oninput = e => {
  S.trS = +e.target.value;
  paint();
};
$('trS').onchange = () => after();

/* 片头、片尾、空着的地方 */
fillSelect('gap', { ...ARTS, off: '只留背景' }, [['', '自动换着来']]);
$('gap').onchange = e => {
  S.gap = e.target.value;
  const G = GAPS.filter(q => q.kind !== 'out').sort((a, b) => b.b - b.a - (a.b - a.a))[0];
  if (G && !playing) seek(G.kind === 'intro' ? Math.min(G.b - 1, G.a + 7) : (G.a + G.b) / 2);
  paint();
  commit();
};
$('endt').oninput = e => {
  S.endt = e.target.value;
  cache.clear();
  paint();
};
$('endt').onfocus = () => {
  const G = lastOf(GAPS);
  if (!playing && G && G.kind === 'out') seek(Math.max(G.a + 1.6, G.b - 5));
};
$('endt').onchange = () => {
  bus.emit('words');
  commit();
};
for (const i of ['ttl', 'sub']) {
  $(i).oninput = e => {
    S[i] = e.target.value;
    paint();
  };
  $(i).onfocus = () => {
    if (!playing && show[0] && show[0].t > 0.1) seek(0);
  };
  $(i).onchange = () => {
    bus.emit('words');
    commit();
  };
}
fillSelect('card', CARDS);
$('card').onchange = e => {
  melt();
  S.card = e.target.value;
  if (!playing) seek(0);
  paint();
  commit();
};
/* 画面特效：改完马上放一段看得出区别的 */
fillSelect('cut', CUTS, [['', '自动换着来']]);
const playPart = (a, b) => {
  stop();
  start(Math.max(0, a), Math.min(dur, b), Math.max(0, a));
};
function demoCut() {
  const t = now(),
    A = show.filter((x, i) => i && x.sec !== show[i - 1].sec && (x.st !== show[i - 1].st || S.lines[x.i].bg));
  const x = A.find(q => q.t > t - 1) || A[0];
  if (x) playPart(x.t - 1.6, x.t + 1.8);
}
function demoBurst() {
  const A = show.filter((x, i) => x.cho && x.t === x.s0 && !(i && show[i - 1].cho && show[i - 1].sec === x.sec)),
    x = A.find(q => q.t > now() - 1) || A[0];
  if (x) playPart(x.t - 1.8, x.t + 2.6);
  else say('还没有副歌。选一句副歌里的歌词，在“分段、副歌、谁唱”里打开“这一段是副歌”就会有。');
}
for (const [k, how] of [
  ['blend', () => showOff()],
  ['burst', demoBurst]
])
  $(k).onchange = e => {
    melt();
    S[k] = e.target.checked;
    after();
    bus.emit('look');
    how();
  };
for (const [k, how] of [
  ['cut', demoCut],
  ['voice', () => showOff()]
])
  $(k).onchange = e => {
    S[k] = e.target.value;
    after();
    how();
  };
$('seal').oninput = e => {
  S.seal = e.target.value;
  paint();
};
$('seal').onchange = () => commit();
$('boost').onchange = e => {
  S.boost = e.target.value;
  paint();
  commit();
};
$('cho').onchange = e => {
  setCho(e.target.checked);
};
/* 标副歌、取消副歌。只选了一句时是这一整段，选了几句时就是这几句 */
function setCho(v) {
  const c = S.lines[lineI()].sec;
  choLines(many() ? picks() : S.lines.flatMap((x, i) => (x.sec === c ? [i] : [])), v);
  after();
}
$('brk').onchange = e => {
  setSel(lineI());
  setBreak(e.target.checked);
  after();
};
for (const k of ['icons', 'moves'])
  $(k).onchange = e => {
    S[k] = e.target.checked;
    after();
  };
fillSelect('lic', ICON_ZH, [
  ['', '自动'],
  ['none', '不要图案']
]);
$('lic').onchange = e => {
  const x = S.lines[hereI()];
  if (e.target.value) x.icon = e.target.value;
  else delete x.icon;
  after();
  showOff();
};
$('bpm').onchange = e => {
  const v = +e.target.value;
  if (v < 40 || v > 220) {
    reform();
    return;
  }
  S.bpm = v;
  S.shift = 0;
  applyBeats();
  paint();
  commit();
};
$('shift').onclick = () => {
  S.shift = S.shift ? 0 : 1;
  applyBeats();
  paint();
  commit();
};
/* 对唱：给一句分配是谁唱的。面板上写的是选中的那句，就只改那句；放着歌按 1、2、3 改的是正在唱的 */
function setWho(i, next) {
  const L = (many() ? picks() : [next ? hereI() : lineI()]).map(k => S.lines[k]).filter(Boolean);
  for (const x of L)
    if (i == null) delete x.who;
    else x.who = i;
  after();
  if (next && L.length === 1 && sel >= 0 && sel < S.lines.length - 1) select(sel + 1);
}
/* 一排“谁唱”的按钮：右边的面板和歌词列表的菜单都用它 */
const whoBtns = (box_, now_, first, fn) =>
  box_.replaceChildren(
    ...[[first, null], ...S.who.map((q, i) => [q.n, i])].map(([n, i]) => {
      const b = mk('button');
      if (i != null) {
        const d = mk('i');
        d.style.background = S.who[i].c;
        b.append(d);
      }
      b.append(n);
      press(b, (now_ ?? null) === i);
      b.onclick = () => fn(i);
      return b;
    })
  );
function whoForm() {
  whoBtns($('whoF'), (S.lines[lineI()] || {}).who, '不分色', setWho);
  const z = $('whoSet');
  if (z.contains(document.activeElement)) return;
  z.textContent = '';
  S.who.forEach((q, i) => {
    const d = mk('div'),
      c = mk('input'),
      n = mk('input');
    c.type = 'color';
    c.value = q.c;
    c.setAttribute('aria-label', q.n + '的颜色');
    n.type = 'text';
    n.maxLength = 12;
    n.value = q.n;
    n.setAttribute('aria-label', '名字');
    c.oninput = () => {
      S.who[i].c = c.value;
      paint();
    };
    c.onchange = () => after();
    n.onchange = () => {
      S.who[i].n = n.value.trim() || q.n;
      after();
    };
    d.append(c, n);
    z.append(d);
  });
}
/* 右边选中的这一句的分段、副歌、谁唱 */
const lineI = () => (S.lines[sel] ? sel : hereI());
function secForm() {
  if (!onEdit() || !S.lines.length) return;
  const i = lineI(),
    x = S.lines[i];
  if (!x) return;
  $('cho').checked = !!x.cho;
  $('brk').checked = i === 0 || x.sec !== S.lines[i - 1].sec;
  $('brk').disabled = i === 0;
  const q = S.who[x.who];
  $('v-sec').textContent = [`第 ${secNo(x)} 段`, x.cho && '副歌', q && q.n].filter(Boolean).join('，');
  whoForm();
}
bus.on('step edited select', secForm);
function moreForm() {
  if (!onEdit() || !show.length) return;
  const i = hereI(),
    x = S.lines[i],
    s = show.find(q => q.i === i);
  if (!x) return;
  $('trOn').checked = S.trOn !== false;
  $('trS').value = S.trS || 1;
  $('trF').hidden = !S.lines.some(q => q.tr);
  $('gap').value = S.gap || '';
  $('card').value = S.card;
  for (const k of ['ttl', 'sub', 'endt']) if (document.activeElement !== $(k)) $(k).value = S[k];
  $('boost').value = S.boost || 'mid';
  for (const k of ['blend', 'burst']) $(k).checked = S[k] !== false;
  $('cut').value = S.cut;
  $('voice').value = S.voice;
  if (document.activeElement !== $('seal')) $('seal').value = S.seal || '';
  const c = new Set(S.lines.filter(q => q.cho).map(q => q.sec)).size;
  $('choNote').textContent = c ? `认出 ${c} 段副歌，进度条上标了黄色。` : '没有找到重复的副歌，可以选中一句，在“分段、副歌、谁唱”里标。';
  $('icons').checked = S.icons !== false;
  $('moves').checked = S.moves !== false;
  $('lic').value = x.icon || '';
  $('lic').options[0].textContent = '自动' + (s && s.ai ? `（现在是${ICON_ZH[s.ai]}）` : '（这句没有）');
  $('bpm').value = beats.length > 1 ? Math.round((60 * (beats.length - 1)) / (lastOf(beats) - beats[0])) : '';
}
bus.on('step side edited select form', moreForm);
bus.on('line', () => playing && moreForm());
