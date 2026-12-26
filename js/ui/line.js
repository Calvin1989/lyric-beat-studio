/* 右边“选中的歌词”：这一句的时间，整句或者单个词，精确到 0.05 秒 */
function lineForm() {
  const x = cur(),
    s = live_(),
    f = document.activeElement;
  $('noLine').hidden = !!x;
  manyForm();
  $('pNo').textContent = $('pSt').textContent = '';
  $('pLine').hidden = !x || many();
  $('zl').disabled = !s;
  for (const b of ['splitL', 'joinL', 'addL', 'delL'])
    $(b).disabled = !x || (b === 'splitL' && !s) || (b === 'joinL' && sel >= S.lines.length - 1);
  press($('ripple'), S.ripple);
  press($('snap'), S.snap);
  $('preview').checked = S.preview !== false;
  $('ear').checked = S.ear !== false;
  $('off').value = S.off;
  $('offv').textContent = (+S.off).toFixed(2) + ' 秒';
  $('tapBtn').disabled = $('alignAll').disabled = $('alignMine').disabled = working || !S.lines.length || S.demo;
  press($('loop'), loopSel);
  $('loop').disabled = !s;
  if (!x) return;
  if (s && selW >= s.W.length) setWord(-1);
  const w = selW >= 0 && s ? s.W[selW] : null;
  $('tName').textContent = w ? w.w : '开始';
  if (f !== $('ls')) $('ls').value = s ? stamp(w ? w.t : s.t) : '未定';
  if (f !== $('le')) $('le').value = s ? stamp(s.end) : '';
  $('eRow').hidden = !!w || !s;
  for (const b of ['nb', 'nf', 'hearA', 'hear', 'hearZ']) $(b).disabled = !s;
  $('redo1').disabled = working || S.demo || !known(x.text);
  $('tapOne').disabled = working || S.demo || !s;
  $('fix').checked = !!x.fix;
  const c = $('chips');
  c.textContent = '';
  [['整句', -1], ...(s ? s.W : []).map((q, k) => [q.w, k])].forEach(([t, k]) => {
    const b = mk('button', '', t);
    press(b, k === selW);
    b.onclick = () => {
      pickWord(k);
      if (s) seek(k < 0 ? s.t + 0.001 : live_().W[k].t + 0.001);
    };
    c.append(b);
  });
  const K = badOf(sel),
    k = K[0];
  $('pNo').textContent = `第 ${sel + 1} 句`;
  $('pSt').textContent = k ? '待核对' : x.fix ? '已确认' : '';
  $('pSt').className = k ? 'warn' : 'okc';
  $('v-fine').textContent = !s ? '' : x.weak ? '没听清' : S.est && !x.heard ? '按句长估算' : '按人声对准';
  $('fixF').hidden = !k;
  if (k) {
    $('fixF').firstChild.textContent = WHY[k][1];
    $('fixGo').hidden = !['none', 'safe', 'wide'].includes(k);
    $('fixGo').textContent = k === 'none' ? '放到播放头' : '自动挪开';
  }
  $('okLine').hidden = !k || k === 'none';
  $('okLine').textContent = bad.size > 1 ? '没问题，看下一处' : '没问题';
  const tw = twins();
  $('same').hidden = !tw.length || !s;
  $('same').textContent = `用到另外 ${tw.length} 句相同的歌词`;
}
bus.on('edited select state fine word bad picks', lineForm);
bus.on('note', t => ($('push').textContent = t));
bus.on('select', (i, { moved }) => {
  if (!moved) return;
  nudge = null;
  $('push').textContent = '';
});
/* 选中了好几句：一起挪、标副歌、谁唱、删除 */
function manyForm() {
  $('pMany').hidden = !many();
  if (!many()) return;
  const L = picks().map(i => S.lines[i]);
  $('mN').textContent = `选中了 ${L.length} 句`;
  $('mOff').textContent = (nudge && nudge.G ? (nudge.acc > 0 ? '+' : '') + nudge.acc.toFixed(2) : '0.00') + ' 秒';
  $('mCho').textContent = L.every(x => x.cho) ? '不是副歌' : '标成副歌';
  $('mDel').textContent = `删除这 ${L.length} 句`;
  const w = L[0].who ?? null;
  whoBtns($('mWho'), L.every(x => (x.who ?? null) === w) ? w : -1, '不分色', setWho);
}
holdBtn('mb', () => shiftLine(-0.05));
holdBtn('mf', () => shiftLine(0.05));
$('mOne').onclick = () => select(sel, false);
$('mCho').onclick = () => setCho(!picks().every(i => S.lines[i].cho));
$('mDel').onclick = () => $('delL').click();
/* 连续点“+”“−”时，每次都从第一下之前的样子算起，所以点回来能完全复原 */
let nudge = null,
  earT = 0;
bus.on('push', r => {
  const a = [];
  if (r.p > 0.004) a.push(`前一句的结尾让了 ${r.p.toFixed(2)} 秒`);
  if (r.n > 0.004) a.push(`后一句的开头让了 ${r.n.toFixed(2)} 秒`);
  $('push').textContent = a.join('，');
});
function shiftLine(d, end) {
  const s = live_();
  if (!s || working) return;
  if (playing) stop();
  const key = [sel, selW, !!end, !!S.ripple, ...also].join();
  if (!nudge || nudge.key !== key || nudge.at !== hist[hi])
    nudge = { key, acc: 0, n: 0, B: shot(sel), G: selW < 0 && !end ? movers() : null };
  const N = nudge,
    B = N.B;
  N.acc += d;
  const val = q => (end ? q.end : selW >= 0 ? q.W[selW].t : q.t),
    was = end ? B.s.end : selW >= 0 ? B.s.W[selW] : B.s.t;
  if (end) endTo(B, B.s.end + N.acc);
  else if (selW >= 0) wordTo(B, selW, was + N.acc);
  else if (N.G) groupTo(N.G, N.acc);
  else moveTo(B, N.acc);
  const note = $('push').textContent;
  after(N.n++ > 0);
  $('push').textContent = note;
  const now_ = val(live_()),
    off = was + N.acc - now_;
  if (Math.abs(off) > 0.004) {
    N.acc = now_ - was;
    $('push').textContent = '到头了，前后已经没有空间。' + (note ? note + '。' : '');
  }
  if (selW >= 0 && !end) pinWord(sel, selW);
  N.at = hist[hi];
  if (end || selW < 0) {
    clearTimeout(earT);
    if (end)
      earT = setTimeout(
        () =>
          settleDrag(sel, 'r', 0).then(ok => {
            if (ok) {
              nudge = null;
              $('push').textContent = '中间的词已经重新听过，贴回人声了。';
            }
          }),
        350
      );
  }
  seek((end ? Math.max(s.t, now_ - 0.6) : now_) + 0.001);
  previewLine(end);
}
/* 按 I、O：只把这一头放到播放头，另一头不动。正在放歌时不打断 */
function edgeHere(end) {
  const s = live_(),
    t = now();
  if (working) return;
  if (!s) {
    if (cur() && !end) $('here').click();
    return;
  }
  const n = show.indexOf(s),
    p = show[n - 1],
    q = show[n + 1];
  if (end ? t < s.t + 0.2 || (q && t > lastOf(q.W).t) : t > s.end - 0.15 || (p && t < p.t + 0.2)) {
    say(end ? '播放头不在这一句后面，没法放结尾。' : '播放头不在这一句前面或里面，没法放开头。');
    return;
  }
  nudge = null;
  const B = shot(sel);
  end ? endTo(B, t) : startTo(B, t);
  after();
  bus.emit('times');
  if (playing) return;
  settleDrag(sel, end ? 'r' : 'l', 0).then(ok => {
    if (ok) $('push').textContent = '中间的词已经重新听过，贴回人声了。';
    previewLine(end);
  });
}
const readTime = v => {
  const m = v
    .trim()
    .replace('：', ':')
    .match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
  return m ? (+m[1] || 0) * 60 + +m[2] : null;
};
function typeTime(id, end) {
  $(id).onfocus = () => $(id).select();
  $(id).onkeydown = e => {
    if (e.key === 'Enter') $(id).blur();
  };
  $(id).onchange = () => {
    const t = readTime($(id).value),
      s = live_();
    $(id).blur();
    if (t == null || !s) {
      say('时间写成 41.25 或 0:41.25 这样。');
      lineForm();
      return;
    }
    shiftLine(t - (end ? s.end : selW >= 0 ? s.W[selW].t : s.t), end);
  };
}
typeTime('ls', false);
typeTime('le', true);
holdBtn('eb', () => shiftLine(-0.05, true));
holdBtn('ef', () => shiftLine(0.05, true));
$('hereE').onclick = () => {
  const s = live_();
  if (s) shiftLine(now() - s.end, true);
};
holdBtn('nb', () => shiftLine(-0.05));
holdBtn('nf', () => shiftLine(0.05));
$('loop').onclick = () => {
  setLoop(!loopSel);
  press($('loop'), loopSel);
  const s = live_();
  if (loopSel && s) start(Math.max(0, s.t - 0.4));
};
$('okLine').onclick = passLine;
$('fixGo').onclick = () => {
  if (badOf(sel)[0] === 'none') {
    $('here').click();
    return;
  }
  if (!dodge(sel)) {
    say('没找到合适的位置，可以在“整个视频”里把字调小一点再拖开。');
    return;
  }
  after();
  measure(live_());
  review();
  paint();
  say('只挪了这一句，不满意可以撤销。');
};
$('here').onclick = () => {
  const s = live_(),
    t = now();
  if (s) shiftLine(t - (selW >= 0 ? s.W[selW].t : s.t));
  else {
    Object.assign(cur(), { t: t - S.off, wt: null, fix: true });
    settle(false);
    after();
  }
};
$('hearA').onclick = hearHead;
$('hear').onclick = () => hearLine();
$('hearZ').onclick = () => hearLine(true);
$('tapOne').onclick = () => tapOne();
$('redo1').onclick = () => {
  stop();
  cur().fix = false;
  autoAlign([sel, sel]);
};
$('fix').onchange = e => {
  cur().fix = e.target.checked;
  if (e.target.checked) cur().weak = false;
  after();
};
$('same').onclick = () => {
  const n = copyRhythm();
  after();
  say(`已经用到另外 ${n} 句，它们的开始时间没有变。`);
};
$('off').oninput = e => {
  S.off = +e.target.value;
  build();
  lineForm();
  paint();
};
$('off').onchange = () => {
  bus.emit('times');
  commit();
};
/* 时间轴上面的两个开关：拖的时候开没开，看一眼就知道 */
for (const k of ['ripple', 'snap'])
  $(k).onclick = () => {
    S[k] = !S[k];
    press($(k), S[k]);
    commit();
    bus.emit('word');
  };
for (const k of ['preview', 'ear'])
  $(k).onchange = e => {
    S[k] = e.target.checked;
    if (k === 'preview' && !S.preview) hush();
    commit();
  };
/* 工具条 */
$('splitL').onclick = () => {
  flush();
  const m = splitLine(selW);
  if (m) {
    say(m);
    return;
  }
  setWord(-1);
  after();
};
$('joinL').onclick = () => {
  flush();
  setWord(-1);
  joinLine();
  after();
};
$('delL').onclick = () => {
  flush();
  const I = picks();
  if (!I.length) return;
  dropLines(I);
  setWord(-1);
  after();
  say(I.length > 1 ? `删掉了 ${I.length} 句。` : '删掉了这一句。', 0, ['撤销', () => travel(-1)]);
};
$('addL').onclick = () => {
  flush();
  const m = addLine();
  if (m) {
    say(m);
    return;
  }
  setWord(-1);
  after();
  editNow();
};
$('alignAll').onclick = () => {
  $('mTap').hidePopover();
  stop();
  if (canHear()) autoAlign();
  else say('自动对齐只会中文和英文歌，请用“逐句打点”。', 1);
};
$('alignMine').onclick = () => {
  $('mTap').hidePopover();
  stop();
  relistenEdited();
};
$('tapLine').onclick = () => {
  $('mTap').hidePopover();
  beginTap(false);
};
$('tapWord').onclick = () => {
  $('mTap').hidePopover();
  beginTap(true);
};
