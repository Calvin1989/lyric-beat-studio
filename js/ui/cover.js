/* 封面：挑一帧画面，加上标题，存成图片 */
const COV = { v: [1080, 1920], p: [1080, 1440], h: [1920, 1080] };
let cov = null,
  covNo = 0;
async function drawCover() {
  if (!cov) return;
  const me = ++covNo,
    [w, h] = COV[cov.r],
    t = cov.t;
  await mediaAt(t);
  if (me !== covNo || !cov) return;
  const w0 = cv.width,
    h0 = cv.height;
  cv.width = w;
  cv.height = h;
  cache.clear();
  pen.big = 1;
  const b = (pen.beat = { ...beatAt(t), p: 0.4 }),
    x = lineAt(t) || show[0];
  g.globalAlpha = 1;
  if (cov.lyric) {
    const c = S.boost;
    S.boost = 'off';
    frame(t);
    S.boost = c;
  } else {
    x ? stage(x, null, t, b) : SCENES[0].draw(null, t, b);
    finish(t);
  }
  if (cov.ttl.trim()) {
    const T = fk(x ? SCENES[x.st].font : 0),
      W = cov.ttl.trim().split(/\s+/).length > 1 || !isC(cov.ttl) ? toks(cov.ttl) : toks(cov.ttl),
      c = fit(
        'C' + cov.ttl + cov.r + cov.size,
        W.map(q => ({ ...q, t: -1 })),
        T,
        w * 0.86,
        h * (w > h ? 0.5 : 0.36) * cov.size,
        1.04,
        420 * cov.size
      ),
      sub = cov.sub.trim(),
      sz = Math.min(w, h) * (w > h ? 0.05 : 0.06),
      tot = c.h + (sub ? sz * 2.1 : 0),
      cy = { top: h * (w > h ? 0.1 : 0.2) + tot / 2, mid: h / 2, low: h * (w > h ? 0.9 : 0.8) - tot / 2 }[cov.y],
      s = g.createLinearGradient(0, cy - tot, 0, cy + tot);
    s.addColorStop(0, 'rgba(10,6,12,0)');
    s.addColorStop(0.3, 'rgba(10,6,12,.62)');
    s.addColorStop(0.7, 'rgba(10,6,12,.62)');
    s.addColorStop(1, 'rgba(10,6,12,0)');
    g.fillStyle = s;
    g.fillRect(0, cy - tot, w, tot * 2);
    pen.shade = 1;
    g.fillStyle = '#ffffff';
    const y = cy - (sub ? sz * 1.05 : 0);
    for (const o of c.items) {
      g.save();
      g.translate(w / 2 + o.x, y + o.y);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = font(fk(T), c.z, o.c);
      LOOKS.plain.paint(o.w.w, c.z, '#ffffff');
      g.restore();
    }
    pen.shade = 0;
    if (sub) {
      g.font = trFont(sz);
      const k = Math.min(1, (w * 0.84) / g.measureText(sub).width);
      g.font = trFont(sz * k);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#ffe2b8';
      g.fillText(sub, w / 2, y + c.h / 2 + sz * 1.1);
    }
  }
  const P = $('cprev');
  P.width = w;
  P.height = h;
  P.getContext('2d').drawImage(cv, 0, 0);
  cv.width = w0;
  cv.height = h0;
  cache.clear();
  $('csafe').hidden = cov.r !== 'v';
  $('ctime').textContent = stamp(t);
}
let covT = 0;
const covSoon = () => {
  clearTimeout(covT);
  covT = setTimeout(drawCover, 40);
};
$('covBtn').onclick = async () => {
  stop();
  cov = { t: now(), r: cv.width > cv.height ? 'h' : 'v', ttl: S.ttl, sub: S.sub, y: 'mid', size: 1, lyric: false };
  $('cttl').value = cov.ttl;
  $('csub').value = cov.sub;
  $('cr').value = cov.r;
  $('cy').value = 'mid';
  $('csize').value = 1;
  $('clyr').checked = false;
  $('cseek').max = dur;
  $('cseek').value = cov.t;
  $('cmsg').textContent = '';
  $('dCov').showModal();
  await loadFonts();
  drawCover();
};
for (const [id, k, f] of [
  ['cttl', 'ttl', e => e.value],
  ['csub', 'sub', e => e.value],
  ['cr', 'r', e => e.value],
  ['cy', 'y', e => e.value],
  ['csize', 'size', e => +e.value],
  ['clyr', 'lyric', e => e.checked],
  ['cseek', 't', e => +e.value]
])
  $(id).oninput = e => {
    if (cov) {
      cov[k] = f(e.target);
      covSoon();
    }
  };
$('cgo').onclick = async () => {
  await drawCover();
  $('cprev').toBlob(
    async b => {
      $('cmsg').textContent = await saveFile(fileName(' 封面.jpg'), b);
    },
    'image/jpeg',
    0.94
  );
};
$('dCov').addEventListener('close', () => {
  cov = null;
  covNo++;
  paint();
});
