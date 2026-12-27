/* 封面：停在哪一帧就用哪一帧，加上标题，存成图片。预览盖在平时的预览上，一放歌就让开 */
let cov = null,
  covNo = 0,
  covFor = '';
function drawTitle(w, h, x) {
  const T = fk(x ? SCENES[x.st].font : 0),
    W = toks(cov.ttl),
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
async function drawCover() {
  if (!cov) return;
  const me = ++covNo,
    P = $('cprev'),
    t = still(now());
  await mediaAt(t);
  if (me !== covNo || !cov) return;
  [P.width, P.height] = SIZES[cov.r];
  cache.clear();
  const b = { ...beatAt(t), p: 0.4 };
  onCanvas(
    P,
    () => {
      pen.bare = true;
      const x = lineAt(t) || show[0];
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
      if (cov.ttl.trim()) drawTitle(P.width, P.height, x);
    },
    b
  );
  cache.clear();
  $('csafe').hidden = cov.r !== 'v';
}
let covT = 0;
const covSoon = () => {
  clearTimeout(covT);
  covT = setTimeout(drawCover, 40);
};
/* 预览框和平时的画面一样居中，留一样的边 */
function covView() {
  $('covV').hidden = !cov || playing || busy;
  if (cov && !playing && !busy) covSoon();
}
bus.on('kind', async k => {
  if (k !== 'cover') {
    cov = null;
    covNo++;
    covView();
    return;
  }
  stop();
  /* 换了歌，标题重新填；同一首歌里改过的都留着 */
  if (covFor !== S.file + S.ttl + S.sub) {
    covFor = S.file + S.ttl + S.sub;
    $('cttl').value = S.ttl;
    $('csub').value = S.sub;
    $('cr').value = S.ratio;
    $('cy').value = 'mid';
    $('csize').value = 1;
    $('clyr').checked = false;
  }
  cov = {};
  covRead();
  covView();
  await loadFonts();
});
const covRead = () =>
  Object.assign(cov, {
    ttl: $('cttl').value,
    sub: $('csub').value,
    r: $('cr').value,
    y: $('cy').value,
    size: +$('csize').value,
    lyric: $('clyr').checked
  });
for (const id of ['cttl', 'csub', 'cr', 'cy', 'csize', 'clyr'])
  $(id).oninput = () => {
    if (!cov) return;
    covRead();
    covSoon();
  };
bus.on('play paint', covView);
async function saveCover() {
  stop();
  await drawCover();
  const b = await new Promise(ok => $('cprev').toBlob(ok, 'image/jpeg', 0.94));
  return saveFile(fileName(' 封面.jpg'), b);
}

/* 发布包直接取片段内清晰的一帧，独立封面编辑的设置保持不动。 */
async function posterAt(a,b) {
  const s = show.find(x => x.end > a && x.t < b);
  const t = clamp(s ? goodAt(s) : a, a, b - 0.001);
  await mediaAt(t);
  const c = mk_(S.ratio);
  cache.clear();
  try {
    onCanvas(c, () => frame(t));
    const blob = await new Promise(ok => c.toBlob(ok,'image/jpeg',0.94));
    if (!blob) throw Error('cover');
    return blob;
  } finally {
    cache.clear();
    c.width = c.height = 1;
  }
}
