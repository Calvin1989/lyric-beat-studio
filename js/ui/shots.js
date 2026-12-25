/* 时间轴上“画面”那一行。一段用同一张背景的是一块；一段里放了好几张照片的，一张一块，
   拖两块中间的线就能改在哪里换，会吸到鼓点上。没拖过的一直跟着拍子自动换 */
let shotCut = null; /* 点中的那条线 { s 哪一句, t 第几秒 }，按 Delete 去掉它 */
const swapsIn = s => (idsOf(s).length > 1 ? swapsOf(s).filter(t => t < s.s1 - 0.05) : []);
function picRuns() {
  const R = [];
  for (const s of show) {
    const ids = idsOf(s).join(),
      n = ids || SCENES[s.st].n,
      l = lastOf(R);
    if (l && l.n === n && l.sec === s.sec) continue;
    const a = l && l.sec === s.sec ? s.t : s.s0;
    if (l) l.b = a;
    R.push({ n, a, b: s.s1, s, sec: s.sec });
  }
  return R.flatMap(r => {
    const T = swapsIn(r.s).filter(t => t > r.a && t < r.b),
      m = t => mediaOf(r.s, t);
    if (!T.length) return [{ ...r, m: m(null) }];
    return [r.a, ...T].map((a, i) => ({ ...r, a, b: T[i] ?? r.b, m: m(a + 0.001), cut: i > 0 }));
  });
}
/* 块里的小图。大照片每一帧都缩一次太慢，缩好的留着 */
function thumbOf(m) {
  if (!m.thumb) {
    const c = (m.thumb = mk('canvas')),
      k = Math.max(80 / m.w, 48 / m.h);
    c.width = 80;
    c.height = 48;
    c.getContext('2d').drawImage(m.v || m.b, (80 - m.w * k) / 2, (48 - m.h * k) / 2, m.w * k, m.h * k);
  }
  return m.thumb;
}
function drawShots(a, b) {
  for (const r of picRuns()) {
    if (r.b < a || r.a > b) continue;
    const x = X(r.a),
      z = Math.max(3, X(r.b) - x - 1.5),
      on = r.cut && shotCut && shotCut.s.sec === r.sec && Math.abs(shotCut.t - r.a) < 0.01;
    c2.fillStyle = skin.pc;
    c2.beginPath();
    c2.roundRect(x, PY, z, PH, 5);
    c2.fill();
    if (z >= 30) {
      c2.save();
      c2.clip();
      let p = Math.max(x, 0) + 9;
      if (r.m) {
        c2.drawImage(thumbOf(r.m), p - 9, PY, 40, PH);
        p += 38;
      }
      c2.fillStyle = skin.pct;
      c2.fillText(r.m ? r.m.name.replace(/\.[^.]+$/, '') : r.n, p, PY + PH / 2 + 0.5);
      c2.restore();
    }
    if (!r.cut || (z < 8 && !on)) continue;
    c2.fillStyle = on ? skin.act : skin.pct;
    c2.fillRect(x - (on ? 2.25 : 1.5), PY + 3, on ? 3 : 1.5, PH - 6);
  }
}
/* 鼠标底下是哪一块，或者哪条线 */
function hitShot(x) {
  const R = picRuns(),
    near_ = R.filter(r => r.cut).sort((p, q) => Math.abs(X(p.a) - x) - Math.abs(X(q.a) - x))[0];
  if (near_ && Math.abs(X(near_.a) - x) < 6) return { k: 'cut', s: near_.s, t: near_.a };
  const t = T(x),
    r = R.find(q => t >= q.a && t < q.b);
  return r && { k: 'pic', s: r.s };
}
/* 换照片就是要踩在鼓点上，所以一直会吸；按住 Alt 不吸。先找听出来的重音，没有再找拍子 */
function toBeat(t, r = 14 / pps) {
  const q = near(onsets, t, r);
  return q === t ? near(beats, t, r) : q;
}
/* 把这一段的切换点换成 A。和这一句用同一组照片的一起换。A 为空就回到自动 */
function setSwaps(s, A) {
  const ids = idsOf(s).join();
  for (const q of show)
    if (q.sec === s.sec && idsOf(q).join() === ids)
      if (A) S.lines[q.i].bgt = A;
      else delete S.lines[q.i].bgt;
}
/* 拖一条线：前后都不越过旁边的线 */
function grabCut(h) {
  const A = swapsIn(h.s),
    j = A.findIndex(t => Math.abs(t - h.t) < 0.01);
  shotCut = { s: h.s, t: h.t };
  return { k: 'cut', s: h.s, A, j, lo: (A[j - 1] ?? h.s.s0) + 0.15, hi: (A[j + 1] ?? h.s.s1) - 0.15 };
}
function dragCut(D, t, free) {
  const q = free ? t : toBeat(t),
    v = clamp(q, D.lo, D.hi);
  D.hit = !free && q !== t && v === q ? q : null;
  setSwaps(D.s, [...D.A.slice(0, D.j), v, ...D.A.slice(D.j + 1)]);
  shotCut.t = v;
  if (playing) stop();
  cue(v + 0.001);
  paint();
}
/* 在第 t 秒加一条线。返回提示，加好了返回空 */
function addCut(t) {
  const s = lineAt(t) || show[0];
  if (!s || idsOf(s).length < 2) return '这一段放了两张以上的照片或视频，才有得换。';
  /* “胶片滚动”是连着走的，没有切换点，先换成一张一张切的 */
  const film = PANS[panOf(s)].per > 1e8;
  if (film) for (const q of show) if (q.sec === s.sec) S.lines[q.i].pan = 'beat';
  /* 边听边按：人会按早按晚一点，吸得远一些；自动排在后面的先去掉，从这里起按一下换一张 */
  const own = !!S.lines[s.i].bgt,
    A = swapsIn(s).filter(q => own || !playing || q < t),
    v = toBeat(t, playing ? 0.18 : undefined);
  if ([s.s0, s.s1, ...A].some(q => Math.abs(q - v) < 0.15)) return '这里离旁边的切换点太近了。';
  setSwaps(
    s,
    [...A, v].sort((a, b) => a - b)
  );
  shotCut = { s, t: v };
  after();
  if (playing && !own) say('这一段从这里起由你来定：边听边按 B，按一下换一张。');
  else if (film) say('这一段原来是“胶片滚动”，连着走没有切换点，已经换成“跟着鼓点切”。');
}
/* 去掉点中的那条线。没有点中的返回假 */
function dropCut() {
  const c = shotCut;
  shotCut = null;
  const s = c && show.find(q => q.i === c.s.i),
    A = s ? swapsIn(s) : [],
    B = A.filter(t => Math.abs(t - c.t) > 0.01);
  if (!c || B.length === A.length) return false;
  setSwaps(s, B);
  after();
  return true;
}
bus.on('select song', () => (shotCut = null));
