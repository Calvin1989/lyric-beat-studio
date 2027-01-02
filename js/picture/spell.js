/* 逐词拼出来：唱一个词出来一个词，前面的都留着，唱完正好是完整的一句。
   字母一个个掉进来；平常的词小、用奶白的纸剪，重点词大、用画里那样东西的材质剪（唱月亮，字就是月亮的表面）；
   绕着主角摆，不压在它身上 */
/* 摆在哪儿。B 是一块块写字的地方，一句按先后分进去；H 是照片的位置，写法和 world.js 的 FORMS 一样 */
const SPELLS = {
  side: p => ({
    B: [{ x: -p.s * 0.215, y: 0.42, w: 0.43, h: 0.72 }],
    H: FORMS.side.at(p).H
  }),
  top: p => (p.wide ? { B: [{ x: 0, y: 0.25, w: 0.86, h: 0.4 }], H: FORMS.top.at(p).H } : { B: [{ x: 0, y: 0.25, w: 0.88, h: 0.32 }], H: FORMS.top.at(p).H }),
  /* 上面一半，下面一半，主角在中间 */
  ring: p =>
    p.wide
      ? {
          B: [
            { x: 0, y: 0.185, w: 0.84, h: 0.27 },
            { x: 0, y: 0.865, w: 0.84, h: 0.2 }
          ],
          H: [
            { x: p.s * 0.05, y: p.air ? 0.53 : 0.76, w: 0.5, h: 0.42 },
            { x: -p.s * 0.33, y: 0.76, w: 0.2, h: 0.28 },
            { x: p.s * 0.37, y: 0.78, w: 0.18, h: 0.24 }
          ]
        }
      : {
          B: [
            { x: 0, y: 0.22, w: 0.88, h: 0.25 },
            { x: 0, y: 0.78, w: 0.88, h: 0.17 }
          ],
          H: [
            { x: p.s * 0.03, y: p.air ? 0.52 : 0.67, w: 0.84, h: 0.31 },
            { x: -p.s * 0.33, y: 0.69, w: 0.3, h: 0.15 },
            { x: p.s * 0.35, y: 0.7, w: 0.28, h: 0.14 }
          ]
        },
  /* 左边一半，右边一半，中间夹着主角 */
  flank: p => ({
    B: [
      { x: -0.287, y: 0.4, w: 0.29, h: 0.6 },
      { x: 0.287, y: 0.45, w: 0.29, h: 0.6 }
    ],
    H: [
      { x: 0, y: p.air ? 0.47 : p.gy, w: 0.27, h: p.air ? 0.54 : 0.68 },
      { x: -p.s * 0.33, y: p.gy + 0.05, w: 0.17, h: 0.2 },
      { x: p.s * 0.33, y: p.gy + 0.06, w: 0.16, h: 0.19 }
    ]
  }),
  /* 字绕着主角写一圈 */
  orbit: p => ({
    B: [{ x: 0, y: p.wide ? 0.53 : 0.47, w: 0.5, h: 0.5 }],
    H: [
      { x: 0, y: p.wide ? 0.53 : 0.47, w: p.wide ? 0.36 : 0.56, h: p.wide ? 0.44 : 0.3, mid: 1 },
      { x: -p.s * 0.35, y: p.gy + 0.04, w: 0.2, h: 0.26 },
      { x: p.s * 0.36, y: p.gy + 0.05, w: 0.18, h: 0.22 }
    ]
  })
};
/* 一句分成几组词。认出了照片的那个词要整个在一组里，不能拆开，也不和旁边的并在一起；只有“的、了”能跟着它 */
function groupsOf(s) {
  const key = 'GP' + s.L.i + '|' + s.L.sc?.pl,
    had = cache.get(key);
  if (had) return had;
  const R = [],
    hit = w => s.mark.has(w);
  for (const p of clumps(s.L))
    p.forEach((w, i) => {
      const o = lastOf(R),
        b = o && lastOf(o),
        cut = b && hit(b) !== hit(w) && !(hit(w) && o.length === 1 && '一两几这那每'.includes(b.w)) && !(hit(b) && p.slice(i).every(q => q.w.length === 1 && '的了着过得地里上下中'.includes(q.w)));
      if (o && !cut && (i || (hit(w) && !s.pics.some(q => q.w === w.t)) || (hit(w) && !hit(b) && o.length === 1 && '一两几这那每'.includes(b.w)))) o.push(w);
      else R.push([w]);
    });
  cache.set(key, R);
  return R;
}
/* 这一句用哪种摆法 */
function spellForm(s) {
  const n = groupsOf(s).length,
    act = actOf(s);
  if (!s.pics[0]) return 'top';
  /* 主角自己当了字母，就不再单独站着；字占满画面 */
  if (act?.own) return 'big';
  if (act?.kind === 'orbit') return 'orbit';
  if (act?.kind === 'sign') return 'sign';
  /* 喷字的站一边，字在另一边，看得出是它喷的 */
  if (act?.kind === 'shoot') return wideNow() ? 'side' : 'top';
  const A = wideNow() ? (n > 3 ? ['side', 'ring', 'flank', 'side'] : ['side', 'top']) : n > 3 ? ['top', 'ring'] : ['top'];
  return A[s.seed % A.length];
}
function spellPlan(q, s) {
  const f = spellForm(s);
  if (f === 'sign') return signPlan(actOf(s).sign, q);
  const r = SPELLS[f === 'big' ? 'top' : f](q);
  if (!s.pics[0] || f === 'big') r.B = [{ x: 0, y: q.wide ? 0.44 : 0.4, w: 0.86, h: q.wide ? 0.62 : 0.4 }];
  return { ...r, gone: f === 'big', B: r.B.map((b, n) => ({ ...b, how: f === 'orbit' ? 'orbit' : 'spell', n, of: r.B.length })) };
}
/* 哪几组是重点：先是唱到了照片的，再是这一句最要紧的那个词。最多两组，全是重点就等于没有重点 */
function hotIn(s, A) {
  const has = (p, f) => p.some(f),
    [a, n] = s.key,
    K = s.L.W.slice(a, a + n),
    act = actOf(s),
    key_ = act?.kind === 'swap' ? s.L.W[act.w] : null,
    pic_ = A.filter(p => has(p, w => w === key_ || s.pics.some(q => q.w === w.t))).sort((p, q) => q.includes(key_) - p.includes(key_)),
    R = [...pic_, ...A.filter(p => !pic_.includes(p) && has(p, w => K.includes(w)))];
  return new Set(R.slice(0, A.length > 2 ? 2 : 1));
}
/* 把分到这一块的几组词排成行，能多大就多大。返回一组组 { x y w z 位置、宽、字号, L 字母 } */
function spellRows(s, b, mw, mh) {
  const key = ['SP', s.L.i, b.n, b.of, mw | 0, mh | 0, cv.width, cv.height, S.size, S.play, s.seed, fontKey()].join('|'),
    had = cache.get(key);
  if (had) return had;
  const act = actOf(s),
    all_ = groupsOf(s),
    actor = actorIn(all_),
    /* 写在图上的那个词不排进来 */
    A = act?.kind === 'face' ? all_.slice(0, -1) : all_,
    hot = hotIn(s, all_),
    cx = s.L.W.some(w => isC(w.w)),
    u = Math.min(cv.width, cv.height),
    /* 分两块的：前一半、后一半，按字数分 */
    all = A.reduce((a, p) => a + unitsOf(p.map(w => w.w).join('')), 0);
  let sum = 0;
  const G = A.filter(p => {
    const n = unitsOf(p.map(w => w.w).join('')),
      at = (sum + n / 2) / all;
    sum += n;
    return b.of < 2 || (at > 0.52 ? 1 : 0) === b.n;
  });
  g.save();
  g.font = font(100, cx);
  g.textBaseline = 'middle';
  /* 一组词在字号 100 时，每个字母在哪 */
  const M = G.map(p => {
    let x = 0;
    const L = [];
    p.forEach((w, i) => {
      if (i && w.sp) x += 26;
      const C = [...w.w],
        nx = s.L.W[s.L.W.indexOf(w) + 1],
        /* 英文的字母跟着这个词唱的长短，一个个出来 */
        len = clamp((nx ? nx.t : s.L.end) - w.t, 0.1, 0.55) * 0.62;
      const sw = act?.kind === 'swap' && s.L.W[act.w] === w ? act : null;
      let more = 0;
      C.forEach((ch, k) => {
        const l = g.measureText(C.slice(0, k).join('')).width,
          r = g.measureText(C.slice(0, k + 1).join('')).width,
          at = w.t + (len * k * (sw ? 0.7 : 1)) / C.length;
        if (sw && k >= sw.at && k < sw.at + sw.n) {
          if (k > sw.at) return;
          /* 图和它顶替的字母差不多高，宽多少就让出多少 */
          const r2 = g.measureText(C.slice(0, k + sw.n).join('')).width,
            m = g.measureText(ch),
            as = aspectOf(sw.p),
            /* oo 用圆的东西顶，就放两个 */
            two = sw.n > 1 && as < 1.7 ? 2 : 1,
            tall = cx ? 104 : Math.max(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, 30),
            h = as > 1.7 ? ((r2 - l) * 1.3) / as : tall * (as < 0.6 ? 1.5 : cx && as > 1.15 ? 1.08 : 1.3),
            q = Math.max(h * as * 0.94, cx ? 0 : 20);
          /* 等这个词别的字母都到了，它最后砸下来 */
          for (let j = 0; j < two; j++)
            L.push({ ch: '', pic: sw.p, of: s.L.i, h, x: x + l + q * (j + 0.5), dy: cx ? 0 : (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2, t: (cx ? (nx?.gl ? nx.t : w.t) : w.t + len * 0.7) + 0.06 + j * 0.1 });
          more = q * two - (r2 - l);
          return;
        }
        L.push({ ch, x: x + more + (l + r) / 2, t: at });
      });
      x += more + g.measureText(w.w).width + 3;
    });
    return { p, L, w: x, hot: hot.has(p) };
  });
  g.restore();
  /* 排成行：地方高，重点词就自己一行；地方扁，大字小字排在同一行，底边对齐 */
  const gap = cx ? 16 : 30,
    big = M.some(m => m.hot && m.w > 620) ? 1.25 : 1.6,
    /* 主角当了字母的那个词最大 */
    k = m => (act?.own && m.L.some(l => l.pic) ? (m.w > 620 ? 1.9 : 2.5) : m.hot ? big : 1),
    lay = (cap, mix) => {
      const R = [];
      for (const m of M) {
        const o = lastOf(R),
          w = m.w * k(m);
        if (o && (mix || (!m.hot && !o.hot)) && o.w + gap + w <= cap) {
          o.M.push([m, o.w + gap]);
          o.w += gap + w;
          o.k = Math.max(o.k, k(m));
          o.hot ||= m.hot;
        } else R.push({ hot: m.hot, k: k(m), w, M: [[m, 0]] });
      }
      const tall = R.reduce((a, r) => a + r.k * 1.12, 0),
        z = Math.min(mh / tall, u * (act?.own ? 0.2 : 0.17) * S.size, ...R.map(r => (mw / r.w) * 100));
      return { R, tall, z, v: z * (mix ? 0.82 : 1) };
    },
    { R, tall, z } = [360, 520, 760, 1100].flatMap(c => [lay(c, false), ...(act?.own ? [] : [lay(c, true)])]).sort((a, c) => c.v - a.v)[0];
  let y = -tall / 2,
    n = b.n * 40;
  const out_ = [];
  R.forEach((r, j) => {
    const w = (r.w * z) / 100,
      slack = Math.max(0, mw - w),
      /* 一行偏左一行偏右，别排得像课文 */
      x = slack * ((j + s.seed) % 2 ? 0.5 : -0.5) * (0.25 + 0.4 * rnd(s.seed + j * 7)) * (R.length > 1 ? 1 : 0.3);
    y += r.k * 1.12;
    for (const [m, x0] of r.M) {
      const q = z * k(m),
        mid = x0 + (m.w * k(m)) / 2;
      out_.push({
        hot: m.hot,
        z: q,
        w: (m.w * q) / 100,
        x: x + ((mid - r.w / 2) * z) / 100,
        y: (y - k(m) * 0.56 - (r.k - k(m)) * 0.1) * z,
        r: (rnd(s.seed + n * 5) - 0.5) * 0.05,
        word: m.p,
        move: actor?.p === m.p ? actor.kind : undefined,
        end: Math.max(...m.L.map(l => l.t)) + 0.2,
        L: m.L.map(l => {
          n++;
          return {
            ...l,
            n,
            x: ((l.x - m.w / 2) * q) / 100,
            y: (Math.sin(n * 0.85 + s.seed) * 0.035 + (rnd(s.seed + n * 3) - 0.5) * 0.05 + (l.dy || 0) / 100) * q,
            h: ((l.h || 0) * q) / 100,
            r: (rnd(s.seed + n * 9) - 0.5) * 0.13,
            k: 1 + (rnd(s.seed + n * 11) - 0.5) * 0.1
          };
        })
      });
    }
  });
  const res = { R: out_, cx, w: Math.max(0, ...out_.map(r => r.w + Math.abs(r.x) * 2)), h: tall * z };
  cache.set(key, res);
  return res;
}
/* 剪字用的料 { key, c 铺开的一块, col 大概什么颜色 }。pic 是照片，就从它身上裁一块；不然用花墙纸、灰泥的纹路染上颜色 */
function stuffOf(p, col, grain) {
  const key = ['stuff', p ? p.id + p.n : col + grain].join('|');
  if (p) {
    const k = stickerOf(p, 300);
    if (k) {
      const v = make_(scraps, key + '|' + skinNow().n, () => cutStuff(k), () => 0.3e6);
      if (!v || v.c) return v;
    } else if (pen.warm || hasCut(p.id)) return null;
  }
  const at = WALL_PICS[grain];
  return baked('stuff|' + col + grain, [at[0]], () => {
    const [c, x] = sheetOf(512, 512),
      e = evenOut(LAND_RAW[at[0]][at[1]]);
    x.fillStyle = col;
    x.fillRect(0, 0, 512, 512);
    /* 浅色的是揉过的纸，深色的是花纹布 */
    x.globalCompositeOperation = isLight(col) ? 'soft-light' : 'overlay';
    x.globalAlpha = 0.85;
    x.drawImage(e, 0, 0, grain === 'damask' ? 1100 : 900, grain === 'damask' ? 740 : 600);
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = isLight(col) ? 0.42 : 0.25;
    x.fillRect(0, 0, 512, 512);
    c.col = col;
    return c;
  });
}
function cutStuff(k) {
  /* 先缩成小图找一圈：哪一块最满，又离中间近 */
  const N = 48,
    [, q] = sheetOf(N, N);
  q.drawImage(k.c, k.pad, k.pad, k.w, k.h, 0, 0, N, N);
  const d = q.getImageData(0, 0, N, N).data,
    sum = [0, 0, 0];
  let best = null,
    n = 0;
  for (const z of [0.56, 0.42, 0.3]) {
    const a = Math.min(k.w, k.h) * z,
      w = Math.max(1, Math.round((a / k.w) * N)),
      h = Math.max(1, Math.round((a / k.h) * N));
    for (let i = 0; i + w <= N; i += 2)
      for (let j = 0; j + h <= N; j += 2) {
        let f = 0,
          l1 = 0,
          l2 = 0;
        for (let v = 0; v < 64; v++) {
          const o = (((j + (((v >> 3) + 0.5) * h) / 8) | 0) * N + ((i + (((v & 7) + 0.5) * w) / 8) | 0)) * 4,
            l = (d[o] + d[o + 1] + d[o + 2]) / 765;
          f += d[o + 3] > 220;
          l1 += l / 64;
          l2 += (l * l) / 64;
        }
        /* 忽明忽暗的剪成字认不清，挑匀一点的 */
        const v = f / 64 + z * 0.3 - Math.sqrt(Math.max(0, l2 - l1 * l1)) * 2 - (Math.abs(i + w / 2 - N / 2) + Math.abs(j + h / 2 - N / 2)) / N / 4;
        if (f > 60 && v > (best?.v ?? -9)) best = { v, a, i, j, w, h };
      }
  }
  /* 细脚伶仃的东西裁不出一整块，不用它 */
  if (!best) return {};
  const a = best.a,
    x0 = k.pad + (best.i / N) * k.w,
    y0 = k.pad + (best.j / N) * k.h;
  for (let i = best.i; i < best.i + best.w; i++)
    for (let j = best.j; j < best.j + best.h; j++) {
      const v = (j * N + i) * 4;
      if (d[v + 3] < 220) continue;
      n++;
      for (let c = 0; c < 3; c++) sum[c] += d[v + c];
    }
  /* 颜色提鲜一点；不深不浅的灰发闷，提成银白 */
  const raw = sum.map(v => v / n),
    dull = Math.max(...raw) - Math.min(...raw) < 34 && raw[1] > 85 && raw[1] < 190,
    up = dull ? 200 / raw[1] : 1,
    avg = raw.map(v => v * up),
    mid = (avg[0] + avg[1] + avg[2]) / 3,
    col = '#' + avg.map(v => Math.round(clamp(mid + (v - mid) * 1.35, 0, 255)).toString(16).padStart(2, '0')).join(''),
    [c, x] = sheetOf(512, 512);
  x.fillStyle = col;
  x.fillRect(0, 0, 512, 512);
  if (dull) x.filter = `brightness(${up.toFixed(2)})`;
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    x.save();
    x.translate(i * 512, j * 512);
    x.scale(i ? -1 : 1, j ? -1 : 1);
    x.drawImage(k.c, x0, y0, a, a, 0, 0, 256, 256);
    x.restore();
  }
  x.filter = 'none';
  /* 明暗收一收，字才认得清 */
  x.globalAlpha = 0.45;
  x.fillRect(0, 0, 512, 512);
  return { c, col };
}
/* 平常的词用什么纸：多半是奶白的；套色印刷的天本来就是纸色，换成深色的墨 */
const plainCol = () => (skinNow().duo ? skinNow().ink[0] : skinNow().stand);
/* 剪好的一个字母 */
function letterOf(ch, z, cjk, o, sd) {
  z = Math.max(18, Math.round(z / 6) * 6);
  const K = skinNow();
  return make_(
    scraps,
    ['LT', ch, z, o.key, o.bare ? 1 : 0, sd % 5, K.n, fontKey()].join('|'),
    () => {
      const f = font(z, cjk),
        pad = Math.ceil(z * 0.16);
      g.save();
      g.font = f;
      const w = g.measureText(ch).width;
      g.restore();
      const [c, x] = sheetOf(Math.ceil(w + pad * 2), Math.ceil(z * 1.3 + pad * 2)),
        [a, y] = sheetOf(c.width, c.height),
        [b, v] = sheetOf(c.width, c.height),
        fat = z * (cjk ? 0.03 : 0.012),
        light = isLight(o.col),
        write = (q, more) => {
          q.font = f;
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          q.lineJoin = 'round';
          q.lineWidth = fat + more;
          q.strokeText(ch, c.width / 2, c.height / 2);
          q.fillText(ch, c.width / 2, c.height / 2);
        };
      write(y, 0);
      y.globalCompositeOperation = 'source-in';
      y.drawImage(o.c, (rnd(sd) * (c.width - 512)) | 0, (rnd(sd + 1) * (c.height - 512)) | 0);
      if (c.width > 512 || c.height > 512) y.drawImage(o.c, 0, 0, c.width, c.height);
      y.globalCompositeOperation = 'source-atop';
      const G = y.createLinearGradient(0, 0, c.width * 0.25, c.height);
      G.addColorStop(0.1, 'rgba(255,255,255,.26)');
      G.addColorStop(0.5, 'rgba(255,255,255,0)');
      G.addColorStop(0.92, 'rgba(20,10,0,.24)');
      y.fillStyle = G;
      y.fillRect(0, 0, c.width, c.height);
      /* 边只留细细一圈 */
      v.fillStyle = v.strokeStyle = light ? '#33271f' : K.rim;
      write(v, z * (light ? 0.06 : 0.1));
      x.shadowColor = 'rgba(16,9,6,.72)';
      x.shadowBlur = z * 0.07;
      x.shadowOffsetX = z * 0.025;
      x.shadowOffsetY = z * 0.05;
      x.drawImage(b, 0, 0);
      x.shadowColor = 'transparent';
      x.drawImage(a, 0, 0);
      if (o.bare) {
        /* 只剩一圈边，里面是空的 */
        x.globalCompositeOperation = 'destination-out';
        x.font = f;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText(ch, c.width / 2, c.height / 2);
        x.globalCompositeOperation = 'destination-over';
        x.globalAlpha = 0.16;
        x.drawImage(a, 0, 0);
      }
      return { c, z };
    },
    b => areaOf(b.c)
  );
}
/* 重点词用什么剪：唱到了哪张照片，就用哪张；没有就用这种风格的深色花纸 */
function hotStuff(s, r, j) {
  const K = skinNow(),
    p = !K.duo && s.pics.find(q => r.word.some(w => w.t === q.w)),
    dark = [K.band, ...K.cut.flat().filter(c => !isLight(c))].filter(c => c !== plainCol()),
    col = dark[(s.seed + j) % dark.length],
    v = (p && stuffOf(p, col, 'damask')) || stuffOf(null, col, 'damask');
  return v && { key: p && v.c?.width ? p.id + p.n : col, c: v.c || v, col: v.col };
}
/* 下一句一开口，上一句整个淡掉，不叠在一起；没人唱、片尾站远了看的时候再都回来 */
function stillHere(s, t) {
  const q = world.st[world.st.indexOf(s) + 1],
    at = pen.at;
  /* 整幅画铺开、站得很远看的时候，字都在 */
  if (pen.flat || pen.far < 1 || q?.kind !== 'line') return 1;
  return Math.max(1 - clamp((t - q.t + 0.22) / 0.22), at && at.kind !== 'line' && at.t > s.t ? clamp((t - at.t + at.lead) / 0.5) : 0);
}
/* 镜头往回走的时候，上次唱的字还剩多浓 */
const oldWords = (s, t) => (s.left ? 1 - clamp((t - s.t + s.lead) / 0.25) : 0);
function drawSpell(s, b, x, y, mw, mh, t) {
  const c = spellRows(s, b, mw, mh),
    on = pen.warm ? 1 : stillHere(s, t);
  if (!c.R.length) return null;
  if (on <= 0) return { w: c.w, h: c.h };
  const u = Math.min(cv.width, cv.height),
    m = g.getTransform(),
    act = actOf(s),
    X = x - b.x * cv.width,
    gun = act?.kind === 'shoot' ? mouthAt(s, planOf(s), X) : null,
    plain = stuffOf(null, plainCol(), 'plaster'),
    /* 大画上再唱到同一句：上次的字先淡掉，再重新拼 */
    old = oldWords(s, t),
    sung = t > s.t && t < s.L.end,
    /* 镜头还在路上就开口了：先把这一行整个留在画面里，镜头到了它正好在自己的位置 */
    keep = (v, half) => {
      const d = half + u * 0.04;
      return !pen.flat && t < s.t + s.tail && d * 2 * m.a < cv.width ? clamp(v, -m.e / m.a + d, (cv.width - m.e) / m.a - d) : v;
    };
  g.save();
  g.globalAlpha *= on;
  if (gun && !b.n) for (const p of groupsOf(s)) drawFlash(gun.mx, gun.my, u, t - p[0].t, s.seed + p[0].t);
  c.R.forEach((r, j) => {
    let o = r.hot ? hotStuff(s, r, j) : plain && { key: plainCol(), c: plain, col: plainCol() };
    if (!o) return;
    if (r.move === 'hollow') o = { ...o, bare: t > r.end + 0.2 };
    const rx = keep(x + r.x, r.w / 2),
      ry = y + r.y,
      row = () => r.L.forEach((l, i) => drawLetter(r, l, i, o, c.cx, t, old, gun && [gun.mx - rx, gun.my - ry]));
    g.save();
    g.translate(rx, ry);
    g.rotate(r.r + jig(s.seed + j, t, 0.006));
    if (r.move === 'run') {
      /* 往前倾着，一冲一冲的 */
      g.translate(Math.sin(t * 7) * r.z * 0.03, 0);
      g.transform(1, 0, -0.2 * ease(clamp((t - r.end) / 0.3)), 1, 0, 0);
    }
    if (r.hot && sung) {
      const k = 1 + 0.035 * pen.beat.p;
      g.scale(k, k);
    }
    const gap = r.move === 'cut' ? out(clamp((t - r.end - 0.1) / 0.22)) : 0;
    if (gap > 0)
      /* 斜着一刀，上下两半错开 */
      for (const d of [-1, 1]) {
        const w = r.w / 2 + r.z,
          k = r.z * 0.12;
        g.save();
        g.translate(d * gap * r.z * 0.11, d * gap * r.z * 0.035);
        g.beginPath();
        g.moveTo(-w, k);
        g.lineTo(w, -k);
        g.lineTo(w, d * r.z * 2);
        g.lineTo(-w, d * r.z * 2);
        g.clip();
        row();
        g.restore();
      }
    else {
      const a = t - r.end;
      if (r.move) actUnder(r, a, t, o, row);
      row();
      if (r.move) actOver(r, a, t, o, s.seed);
    }
    g.restore();
  });
  if (act?.kind === 'face') drawFace(s, X, t, old);
  g.restore();
  return { w: c.w, h: c.h };
}
/* 画一个字母，坐标以这组词的正中为准。gun 是喷字的口子在哪儿 */
function drawLetter(r, l, i, o, cx, t, old, gun) {
  const late = t < l.t,
    a = late ? 9 : t - l.t;
  if (late && !old) return;
  g.save();
  g.globalAlpha *= late ? old : clamp(a / 0.07);
  if (l.pic) {
    /* 当字母的图：从上面砸下来，压扁一下。主角是自己飞过来的，到了只压扁一下 */
    const k = stickerOf(l.pic, l.h),
      came = isHero(l.pic) && !allHeroes(),
      /* 它已经动身去下一句了 */
      off = came && pen.at?.L?.i !== l.of,
      f = came ? 1 : clamp(a / 0.2),
      b = Math.max(0, came ? a : a - 0.2),
      q = came || a > 0.2 ? 0.16 * Math.exp(-b * 9) * Math.cos(b * 28) : 0;
    if (k && !off) {
      g.translate(l.x, l.y - (1 - f * f) * r.z * 2.2);
      g.rotate((1 - f) * 0.5 + l.r * 0.5 + jig(l.n, t, 0.02));
      g.scale(1 + q, 1 - q);
      stick(k, 0);
      noteHit(l.of, 'swap', 0, 0, l.h * aspectOf(l.pic), l.h);
    }
    g.restore();
    return;
  }
  const B = letterOf(l.ch, r.z, cx, o, l.n);
  if (B) {
    /* 旁边砸下来一张图，被撞歪，再晃回来 */
    const at = r.L.findIndex(q => q.pic),
      b = at < 0 ? -1 : t - r.L[at].t - 0.18,
      far = b > 0 ? (i < at ? -1 : 1) / (1 + Math.abs(i - at) * 0.5) : 0,
      [mx, my, mr, kx, ky, ma] = moved(r.move, t - r.end, i, r.z, t, r.L.length),
      X = l.x + mx + far * Math.exp(-b * 7) * r.z * 0.16,
      Y = l.y + my,
      R = l.r + mr + far * 0.5 * Math.exp(-b * 5) * Math.cos(b * 16) + jig(l.n, t, 0.012);
    /* 被擦过的字只剩淡淡一点 */
    g.globalAlpha *= ma * (r.move === 'erase' ? 1 - 0.62 * ease(clamp(((t - r.end - 0.25) / 0.9) * (r.L.length + 1) - i - 0.5)) : 1);
    if (kx !== 1 || ky !== 1) {
      g.translate(X, Y);
      g.scale(kx, ky);
      g.translate(-X, -Y);
    }
    if (gun) {
      const f = 1 - (1 - clamp(a / 0.24)) ** 3;
      putBit(B, r.z, gun[0] + (X - gun[0]) * f, gun[1] + (Y - gun[1]) * f - Math.sin(Math.PI * f) * r.z * 0.3, R + (1 - f) * 1.8 * (l.n % 2 ? 1 : -1), l.k * (0.15 + 0.85 * f + 0.12 * Math.sin(Math.PI * clamp((a - 0.18) / 0.2))));
    } else {
      /* 一个从上面掉下来，下一个从下面弹上来 */
      const e = 1 - spring(a);
      putBit(B, r.z, X, Y + (l.n % 3 ? -1 : 1) * e * r.z * 0.55, R + e * 0.7 * (l.n % 2 ? 1 : -1), l.k * (1 - 0.5 * e));
    }
  }
  g.restore();
}
/* 一串词里每个字、每个英文字母：[{ ch, x 在字号 100 时的位置, t 什么时候来, p 哪一组 }] */
function oneRow(s, P, key) {
  const id = [key, s.L.i, fontKey()].join('|'),
    had = cache.get(id);
  if (had) return had;
  const cx = s.L.W.some(w => isC(w.w)),
    L = [];
  let x = 0;
  g.save();
  g.font = font(100, cx);
  P.forEach((p, j) => {
    if (j) x += cx ? 20 : 30;
    p.forEach((w, i) => {
      if (i && w.sp) x += 26;
      const C = [...w.w];
      C.forEach((ch, k) => {
        const q = g.measureText(ch).width;
        L.push({ ch, x: x + q / 2, t: w.t + (k / C.length) * 0.25, p, n: L.length });
        x += q + 2;
      });
    });
  });
  g.restore();
  const r = { L, w: x, cx };
  cache.set(id, r);
  return r;
}
/* 绕着主角写一圈，从左上往右上，越长绕得越多 */
function drawOrbit(s, b, x, t) {
  const on = pen.warm ? 1 : stillHere(s, t),
    u = Math.min(cv.width, cv.height),
    A = groupsOf(s),
    hot = hotIn(s, A),
    c = oneRow(s, A, 'OB'),
    a = mainAt(s, planOf(s), x - b.x * cv.width),
    r0 = Math.max(a.h, Math.min(a.w, a.h * 1.25)) / 2,
    old = oldWords(s, t);
  let z = u * 0.15 * S.size;
  /* 最多绕大半圈 */
  while (z > u * 0.05 && (c.w * z) / 100 > (r0 + z * 0.72) * 5) z *= 0.94;
  const R = r0 + z * 0.72,
    plain = stuffOf(null, plainCol(), 'plaster'),
    turn = Math.sin(t * 0.5 + s.seed) * 0.05;
  g.save();
  g.globalAlpha *= on;
  if (on > 0)
    for (const l of c.L) {
      const late = t < l.t,
        q = late ? 9 : t - l.t;
      if (late && !old) continue;
      const o = hot.has(l.p) ? hotStuff(s, { word: l.p }, 0) : plain && { key: plainCol(), c: plain, col: plainCol() },
        B = o && letterOf(l.ch, z, c.cx, o, l.n);
      if (!B) continue;
      const v = ((l.x - c.w / 2) * z) / 100 / R + turn,
        e = 1 - spring(q);
      g.save();
      g.globalAlpha *= late ? old : clamp(q / 0.07);
      g.translate(a.x, a.y);
      g.rotate(v);
      putBit(B, z, 0, -R - e * z * 0.6, (rnd(s.seed + l.n * 9) - 0.5) * 0.1 + e * 0.5, 1 - 0.5 * e);
      g.restore();
    }
  g.restore();
  return { w: R * 2 + z, h: R * 2 + z };
}
/* 最后那个词写在主角身上 */
function drawFace(s, X, t, old) {
  const p = lastOf(groupsOf(s)),
    a = mainAt(s, planOf(s), X),
    f = faceOf(s.pics[0]),
    c = oneRow(s, [p], 'FC'),
    z = Math.min(((a.w * f[2]) / c.w) * 100, a.h * 0.36, Math.min(cv.width, cv.height) * 0.26),
    o = hotStuff({ ...s, pics: [] }, { word: p }, 0);
  if (!o) return;
  for (const l of c.L) {
    const late = t < l.t,
      q = late ? 9 : t - l.t,
      B = (!late || old) && letterOf(l.ch, z, c.cx, o, l.n);
    if (!B) continue;
    /* 像盖章一样按上去 */
    const k = 1 + 0.9 * (1 - ease(clamp(q / 0.16)));
    g.save();
    g.globalAlpha *= late ? old : clamp(q / 0.07);
    putBit(B, z, a.x + f[0] * a.w + ((l.x - c.w / 2) * z) / 100, a.y + f[1] * a.h + Math.sin(l.n * 1.3) * z * 0.03, (rnd(s.seed + l.n * 9) - 0.5) * 0.12, k);
    g.restore();
  }
}
