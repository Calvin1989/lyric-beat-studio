/* 照着 world.js 排好的画来画。一层一层叠：天地或者墙 → 远处和天上的 → 大词 → 主角 → 角上的花草 → 字。
   镜头只管在画上走，唱过的东西和字都留在原处 */
/* 动作都是连着的，不一格一格跳：冒出来时像弹簧，冲过一点再回来；停着的东西像被风吹着，慢慢地晃 */
const spring = a => (a < 0 ? 0 : a > 0.75 ? 1 : 1 - Math.exp(-a * 11) * Math.cos(a * 17) * (1 - a / 0.75)),
  popStep = a => (a < 0 ? 0 : 0.45 + 0.55 * spring(a)),
  jig = (s, t, k) => Math.sin(t * (0.8 + 0.5 * rnd(s + 3)) + rnd(s) * 6.28) * k,
  ease = p => ((p = clamp(p)), p * p * (3 - 2 * p));
/* 纸面的颗粒和纤维 */
let grainOf = null;
function paperGrain(x) {
  if (!grainOf) {
    grainOf = document.createElement('canvas');
    grainOf.width = grainOf.height = 512;
    const q = grainOf.getContext('2d'),
      d = q.createImageData(512, 512);
    for (let i = 0; i < 262144; i++) {
      const v = rnd(i) * 0.7 + rnd((i >> 1) + 9e5) * 0.3,
        k = v > 0.5 ? 255 : 0;
      d.data.set([k, k, k, Math.abs(v - 0.5) * 62], i * 4);
    }
    q.putImageData(d, 0, 0);
    q.lineWidth = 1;
    for (let i = 0; i < 170; i++) {
      const a = rnd(i) * 6.28,
        X = rnd(i + 200) * 512,
        Y = rnd(i + 400) * 512,
        l = 6 + rnd(i + 600) * 20;
      q.strokeStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(60,40,20,.13)';
      q.beginPath();
      q.moveTo(X, Y);
      q.quadraticCurveTo(X + Math.cos(a) * l * 0.5 + 3, Y + Math.sin(a) * l * 0.5, X + Math.cos(a) * l, Y + Math.sin(a) * l);
      q.stroke();
    }
  }
  return x.createPattern(grainOf, 'repeat');
}
/* 镜头在第 t 秒看着哪里：x y 画上的位置，z 放大多少，i 停在第几站。
   停着的时候也一直慢慢地挪，动身和停下都接着那个速度，所以从头到尾没有顿一下的地方。
   大画上隔得远的两句不扫过去，看着晕：像翻画报一样，上一格化开，下一格露出来。这时 from 是上一格的镜头，k 化开了几成 */
function camAt(t) {
  const A = world.st;
  let i = 0;
  while (i < A.length - 1 && A[i + 1].t - A[i + 1].lead <= t) i++;
  const s = A[i],
    p = A[i - 1],
    q = A[i + 1],
    /* 停在 o 的那一阵：从几秒到几秒，每秒挪多少 */
    stay = (o, n) => {
      const a = o.t + o.tail,
        b = Math.max(a + 0.3, n ? n.t - n.lead : dur),
        d = o.z < 1 ? 0 : Math.min(0.036, (b - a) * 0.014);
      return { a, b, d, v: (2 * d) / (b - a) };
    },
    S1 = stay(s, q),
    at = (o, k, c) => [o.x + k.d * c, o.y, o.z * (1 + 0.022 * (c + 1))];
  if (!p || t >= S1.a) {
    const c = p ? clamp(((t - S1.a) / (S1.b - S1.a)) * 2 - 1, -1, 1) : clamp(t / Math.max(1, S1.b), 0, 1);
    const [x, y, z] = at(s, S1, c);
    return { x, y, z, i };
  }
  const S0 = stay(p, s),
    a = at(p, S0, 1),
    b = at(s, S1, -1),
    T = S1.a - (s.t - s.lead),
    k = clamp((t - s.t + s.lead) / T),
    k2 = k * k,
    k3 = k2 * k,
    e = ease(k),
    /* 走到一半稍微退远一点，再凑近 */
    flat = world.kind === 'mural' && s.z === 1 && p.z === 1,
    far = Math.hypot(s.x - p.x, s.y - p.y),
    back = flat ? 1 / (1 + 0.07 * Math.sin(Math.PI * k)) : 1;
  if (flat && far > 1.2) {
    const u = t - s.t + s.lead,
      on = (o, S_) => at(o, S_, ((t - S_.a) / (S_.b - S_.a)) * 2 - 1),
      [x, y, z] = on(s, S1),
      [fx, fy, fz] = on(p, S0);
    return { x, y, z, i, k: ease(u / Math.min(T, s.lead + 0.3)), from: { x: fx, y: fy, z: fz, i: i - 1 } };
  }
  return {
    x: (2 * k3 - 3 * k2 + 1) * a[0] + (k3 - 2 * k2 + k) * T * S0.v + (3 * k2 - 2 * k3) * b[0] + (k3 - k2) * T * S1.v,
    y: a[1] + (b[1] - a[1]) * e,
    z: Math.exp(Math.log(a[2]) + (Math.log(b[2]) - Math.log(a[2])) * e) * back,
    i
  };
}
/* 大画上散着的花草和碎纸 */
function drawDec(cx, cy, z, t) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    /* 拼画报时一块接一块，边上那一丛要多留点，不能齐着边切掉 */
    rx = 0.5 / z + (pen.flat ? 0.6 : 0.25),
    sway = Math.sin(t * 0.9) * 0.02;
  for (const o of world.dec) {
    if (Math.abs(o.x - cx) > rx || Math.abs(o.y - cy) > rx) continue;
    const X = W / 2 + (o.x - cx) * W + Math.cos(o.a) * o.d * u * 1.5,
      Y = H / 2 + (o.y - cy) * H + Math.sin(o.a) * o.d * u * 1.5;
    if (o.id[0] === '#') drawScrap(o, X, Y, Math.round((o.h * u) / 30) * 30, o.a + 1.57);
    else putPic(o, X, Y, o.h * u * 1.5, o.h * u, { r: o.a + 1.57 + sway, seed: o.seed, t });
  }
}
/* 四个角，从最空的排起，不压着字和主角。q 是这一站的版面，没有字的站不用给 */
function cornersOf(o, q) {
  const wide = wideNow(),
    k = (o.s || 1) * (['band', 'stand'].includes(formOf(o)) ? -1 : 1),
    xs = wide ? 0.415 : 0.37,
    top = wide ? 0.15 : 0.07,
    low = wide ? 0.82 : 0.9,
    tr_ = q && o.L?.tr ? lastOf(q.B) : null,
    box = q ? [...q.B.map(b => [b.x, b.y, b.w, b.h]), ...(tr_ ? [[tr_.x, tr_.y + tr_.h / 2 + 0.06, tr_.w, 0.12]] : []), ...q.H.slice(0, o.pics.length).map((b, n) => [b.x, b.mid || (q.air && !n) ? b.y : b.y - b.h / 2, b.w, b.h])] : [],
    over = ([x, y]) => box.reduce((a, b) => a + Math.max(0, b[2] / 2 + 0.06 - Math.abs(x - b[0])) * Math.max(0, b[3] / 2 + 0.08 - Math.abs(y - b[1])), 0);
  return [
    [k * xs, top],
    [-k * xs, top],
    [k * xs, low],
    [-k * xs, low]
  ].sort((a, b) => over(a) - over(b));
}
/* 时不时来串门的那一样：开头、没人唱的时候、片尾都在，唱着的时候隔几句才来一回（见 planStar）。
   来的时候待在空着的角上，走的时候飞出画面。画在字的后面，飞过去也挡不住歌词 */
function drawStar(t, C) {
  const p = world.star;
  if (!p || pen.bare) return;
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    A = world.st,
    s = A[C.i],
    q = A[C.i - 1],
    spot = (o, i) => {
      const at = cornersOf(o, o.kind === 'line' && planOf(o))[0],
        x = 0.5 + at[0],
        y = at[1] + 0.04 * rnd(i * 7);
      return o.star ? [x, y] : [x < 0.5 ? -0.2 : 1.2, y - 0.12];
    };
  if (!s.star && !q?.star) return;
  const b = spot(s, C.i),
    a = q ? spot(q, C.i - 1) : b,
    k = q ? out(clamp((t - s.t + s.lead + 0.15) / (s.lead + s.tail))) : 1,
    T = t,
    far = s.z < 1 || s.kind === 'end' ? 0.6 : 1,
    x = a[0] + (b[0] - a[0]) * k,
    y = a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 0.06;
  putPic(p, x * W + Math.sin(T * 1.1) * u * 0.012, y * H + Math.sin(T * 1.9) * u * 0.014, u * 0.24 * far, u * 0.19 * far, {
    r: Math.sin(T * 1.3) * 0.09 + Math.sin(k * Math.PI) * 0.35 * Math.sign(b[0] - a[0] || 1),
    seed: 5,
    t
  });
}
/* 贴纸怎么进来。a 来了多久，返回 [横着差多少, 竖着差多少, 歪多少, 横着多大, 竖着多大]，差多少按它自己的高算。
   pop 弹出来，slap 从近处拍上去，slide 从旁边滑进来，swing 荡几下，fold 像翻开的折纸，rise 从地上长出来 */
const COMES = {
  pop: a => [0, 0, 0, popStep(a), popStep(a)],
  slap: a => {
    const k = 1 + 0.9 * (1 - ease(a / 0.2)) + 0.05 * Math.sin(clamp((a - 0.2) / 0.25) * Math.PI) * -1;
    return [0, 0, 0.18 * (1 - ease(a / 0.2)), k, k];
  },
  slide: a => [1.1 * (1 - spring(a)), 0, -0.2 * (1 - spring(a)), 1, 1],
  swing: a => [0, -0.35 * (1 - ease(a / 0.25)), 0.5 * Math.exp(-a * 4) * Math.cos(a * 9), 1, 1],
  fold: a => [0, 0, 0, spring(a), 1],
  rise: a => [0, 0, 0, 1 + 0.25 * (1 - spring(a)), Math.max(0.02, spring(a))]
};
/* 站在地上的和飘着的，各有各的进法 */
const comeOf = (foot, n) => (foot ? ['rise', 'slide', 'pop', 'fold'] : ['slap', 'swing', 'pop', 'slide', 'fold'])[n % (foot ? 4 : 5)];
/* 贴一张照片。x y 像素，bw bh 最多占多大；foot 脚踩在 y 上，不然中心在 y */
function putPic(p, x, y, bw, bh, { foot = false, a = 9, r = 0, seed = 0, t = 0, up = 0, flip = false, sung = 9, come = 'pop', side = 1, kick = [0, 0] } = {}) {
  if (a < 0) return null;
  const as = aspectOf(p),
    h = Math.min(bh, bw / as),
    s = stickerOf(p, h);
  if (!s) return null;
  const bump = sung >= 0 && sung < 0.42 ? 0.09 * Math.sin((sung / 0.42) * Math.PI) * (1 - sung) : 0,
    [dx, dy, tilt, zx, zy] = a > 1.2 ? [0, 0, 0, 1, 1] : COMES[come](a),
    z = 1 + bump;
  if (foot) {
    /* 脚下的影子 */
    const w = h * as * 0.5 * Math.max(0.01, Math.min(1, zx * zy));
    g.save();
    g.translate(x + dx * h * side, y);
    g.scale(1, 0.13);
    const G = g.createRadialGradient(0, 0, 0, 0, 0, w);
    G.addColorStop(0, 'rgba(18,12,10,.5)');
    G.addColorStop(0.6, 'rgba(18,12,10,.26)');
    G.addColorStop(1, 'rgba(18,12,10,0)');
    g.fillStyle = G;
    g.beginPath();
    g.arc(0, 0, w, 0, 7);
    g.fill();
    g.restore();
  }
  g.save();
  g.translate(x + (dx * side + kick[0]) * h, y - up + dy * h);
  g.rotate(r + kick[1] + tilt * side + jig(seed, t, foot ? 0.004 : 0.012));
  g.scale(zx, zy);
  stick(s, foot ? (-h / 2) * z : 0, z, flip);
  g.restore();
  return { w: h * as, h };
}
/* 字是不是写在画里、跟着画走的；不然就是固定在屏幕下面的字幕 */
const inPic = () => !modeNow() || modeNow() === 'word',
  /* 这一站的字现在是哪种放法，字幕没有 */
  formOf = s => (modeNow() === 'word' ? s.form && spellForm(s) : modeNow() ? '' : s.form);
/* 这一站的版面 */
function planOf(s) {
  const P = placeInfo(s.sc.pl),
    wide = wideNow(),
    nowhere = !!(P.wall || P.lie === 'up' || P.lie === 'down'),
    p = s.pics[0],
    q = {
      wide,
      nowhere,
      s: s.s,
      air: !p || nowhere || floats(p.id),
      gy: wide ? (nowhere ? 0.93 : 0.92) : 0.83
    };
  /* 大画上不写字，空得出地方，东西放大一点 */
  if (pen.mode === 'none' && nowhere) return { ...q, B: [], H: SOLO(q).H.map(b => ({ ...b, x: b.x * 1.1, y: b.y + 0.07, w: b.w * 1.25, h: b.h * 1.25 })) };
  const f = formOf(s);
  if (modeNow() === 'word' && f) return { ...q, ...spellPlan(q, s) };
  return f ? { ...q, ...FORMS[f].at(q) } : modeNow() ? { ...q, ...SOLO(q) } : q;
}
/* 唱到的那几样。sky 为真只画太阳、月亮这些，它们在最后面 */
function drawPics(s, q, X, t, sky) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    kick = kickOf(s, q, t);
  for (let k = Math.min(3, s.pics.length) - 1; k >= 0; k--) {
    const p = s.pics[k],
      b = q.H[k],
      fly = q.nowhere || floats(p.id),
      cutoff = flatCut(p),
      high = k > 0 && SKYLY.has(p.id),
      foot = !fly && !cutoff && !b.mid;
    if (high !== sky || (q.gone && !k)) continue;
    let y = b.y * H;
    /* 半身照要贴着画面底边，或者藏在缎带后面，看不到切断的地方；会飞的第二、第三样也飘起来 */
    if (cutoff && formOf(s) !== 'band' && q.nowhere) y = b.y * H;
    else if (cutoff) y = H * (formOf(s) === 'band' ? q.B[0].y + 0.01 : 1.012) - Math.min(b.h * H, (b.w * W) / aspectOf(p)) / 2;
    else if (high) y = H * 0.2;
    else if (fly && !b.mid && !(k === 0 && q.air)) y = (b.y - b.h * 0.55) * H;
    /* 头一样在天上时，后面走路的还是站在地上 */
    else if (foot) y = Math.max(b.y, q.gy - 0.2) * H;
    /* 字占了半边天的，太阳月亮就挂到主角那边，不藏在字后面 */
    const x = X + (high && ['side', 'plate', 'note', 'card', 'letter'].includes(formOf(s)) ? s.s * 0.4 : b.x) * W,
      up = fly ? Math.sin(t * 1.7 + k * 2) * u * 0.012 : t - s.t < s.len ? pen.beat.p * u * 0.008 : 0,
      z = putPic(p, x, y, b.w * W, b.h * H, {
      foot,
      a: s.first ? 9 : t - p.t,
      come: comeOf(foot, s.seed + k),
      flip: !k && kick.flip,
      kick: k ? [0, 0] : kick,
      side: b.x < 0 ? -1 : 1,
      sung: t - p.w,
      seed: s.seed + k * 9,
      t,
      r: (rnd(s.seed + k * 5) - 0.5) * (fly ? 0.16 : 0.05),
      up
    });
    if (z) noteHit(s.L.i, p.slot, x, y - up - (foot ? z.h / 2 : 0), z.w, z.h);
  }
}
/* 周围的摆设。far 远处和天上的，near 长在镜头跟前的 */
function drawSet(s, X, cx, t, near) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    wide = wideNow();
  s.set.forEach((o, k) => {
    if (!!o.near !== near) return;
    /* 远的走得慢、近的走得快 */
    const d = pen.flat ? 0 : s.x - cx,
      h = o.h * u;
    if (o.near)
      putPic(o, X + d * W * 0.12 + o.c * W * (0.47 - o.dx * (u / W)), o.y * H - (o.up ? 0 : h * 0.42), h * 1.5, h, {
        r: o.r + Math.sin(t * 1.1 + k) * 0.02,
        seed: s.seed + k,
        t,
        flip: o.c > 0
      });
    else if (o.far) putPic(o, X - d * W * 0.14 + o.x * W, (wide ? 0.745 : 0.7) * H, h * 1.6, h, { foot: true, seed: s.seed + k, t });
    else
      putPic(o, X - d * W * 0.1 + o.x * W + Math.sin(t * 0.35 + k) * u * 0.012, (wide ? o.y : o.y * 0.55) * H + Math.sin(t * 1.3 + k * 2) * u * 0.008, h * 1.6, h, {
        seed: s.seed + k,
        t
      });
  });
}
/* 一块字该写哪几个词 */
const partOf = (s, part) => {
  const W = s.L.W,
    [a, n] = s.key;
  return part === 'key' ? W.slice(a, a + n) : part === 'before' ? W.slice(0, a) : part === 'after' ? W.slice(a + n) : W;
};
/* 牌子排成几行，找放得下的最大字号 */
function flowPlates(id, W, mw, mh, max, lh = 1.72) {
  const key = ['PL', id, mw | 0, mh | 0, fontKey()].join('|');
  let c = cache.get(key);
  if (c) return c;
  const P = platesOf(W, 9),
    cx = W.some(w => isC(w.w)),
    lay_ = z => {
      g.font = font(z, cx);
      const R = [];
      let r = null;
      for (const p of P) {
        const ws = p.map((w, i) => ({ w, s: i && w.sp ? z * 0.26 : 0, q: g.measureText(w.w).width })),
          q = ws.reduce((a, o) => a + o.s + o.q, 0) + z * 0.72;
        if (q > mw) return null;
        if (!r || r.w + z * 0.16 + q > mw) R.push((r = { w: 0, L: [] }));
        else r.w += z * 0.16;
        r.L.push({ ws, x: r.w, q });
        r.w += q;
      }
      return R.length * z * lh <= mh ? R : null;
    };
  let a = 20,
    b = max;
  while (b - a > 2) {
    const m = (a + b) / 2;
    lay_(m) ? (a = m) : (b = m);
  }
  const R = lay_(a) || [];
  c = {
    z: a,
    h: R.length * a * lh,
    L: R.flatMap((r, j) => r.L.map(o => ({ ...o, x: o.x + o.q / 2 - r.w / 2, y: (j - (R.length - 1) / 2) * a * lh })))
  };
  cache.set(key, c);
  return c;
}
/* 画一块字，(x, y) 是正中。返回它占了多大 */
function drawBlock(s, b, x, y, t, k) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    K = skinNow(),
    words = partOf(s, b.part);
  if (!words.length) return null;
  const mw = b.w * W,
    mh = b.h * H,
    size = S.size,
    id = s.L.i + '|' + (b.part || '') + '|' + size,
    /* 大画上再唱到同一句，镜头往回走的时候，上次的字先淡掉，再一个词一个词重新出来 */
    old = oldWords(s, t),
    age = w => (old && t < w.t ? 9 : t - w.t),
    dim = w => (t < w.t ? old : 1),
    cols = K.cut[world.kind === 'mural' ? s.seed % 3 : s.sc.pal];
  if (b.how === 'spell') return drawSpell(s, b, x, y, mw, mh, t);
  if (b.how === 'orbit') return drawOrbit(s, b, x, t);
  if (b.how === 'arc') return drawArc(s, words, x, y, b.w * Math.min(W, H * 1.25), cols, age, t, size);
  if (b.how === 'plate' || b.how === 'balloons') {
    const air = b.how === 'balloons',
      c = flowPlates(id + b.how, words, mw, mh, u * (air ? 0.11 : 0.13) * size, air ? 2.1 : 1.72);
    c.L.forEach((o, i) => {
      const a = age(o.ws[0].w);
      if (a < 0) return;
      if (air) {
        drawBalloon(s, o, c.z, x, y, i, a, t);
        return;
      }
      const hot = o.ws.some(q => s.mark.has(q.w)),
        pair = K.plate[hot ? 1 : 0],
        z = popStep(a);
      g.save();
      g.globalAlpha *= dim(o.ws[0].w);
      g.translate(x + o.x, y + o.y);
      g.rotate((rnd(s.seed + i * 3) - 0.5) * 0.07 + jig(s.seed + i, t, 0.004));
      g.scale(z, z);
      sprite('plate' + pair, o.q, c.z * 1.36, () => plateShape(o.q, c.z * 1.36, pair, u));
      let X = -o.q / 2 + c.z * 0.36;
      for (const q of o.ws) {
        X += q.s;
        putBit(bitOf(q.w.w, c.z, isC(q.w.w), 'ink', pair[1]), c.z, X + q.q / 2, 0);
        X += q.q;
      }
      g.restore();
    });
    return { x, y, w: Math.max(...c.L.map(o => Math.abs(o.x) + o.q / 2)) * 2, h: c.h };
  }
  const how = b.how || 'cut',
    c = fit('CO' + id + how + (b.max || ''), words, mw, mh, how === 'ink' ? 1.3 : 1.12, u * (how === 'ink' ? 0.15 : b.max || 0.25) * size),
    w = Math.max(...c.items.map(o => Math.abs(o.x) + o.q / 2)) * 2;
  if (b.sheet) {
    const a = s.first ? 9 : t - s.t + 0.1;
    g.save();
    g.translate(x, y);
    g.rotate(b.sheet.r);
    g.scale(popStep(a), popStep(a));
    sprite('sheet' + (s.seed % 89) + (b.sheet.kind || ''), b.sheet.w * W, b.sheet.h * H, () => sheetShape(b.sheet.w * W, b.sheet.h * H, s.seed % 89, u, b.sheet.kind));
    g.restore();
    if (a < 0) return null;
    g.save();
    g.translate(x, y);
    g.rotate(b.sheet.r);
    x = y = 0;
  }
  if (b.band) {
    const a = s.first ? 1 : out(clamp((t - s.t + 0.2) / 0.3));
    if (a <= 0) return null;
    g.save();
    g.beginPath();
    g.rect(x - W, 0, W * 2 * a, H * 2);
    g.clip();
    g.translate(x, y);
    const bw = w + c.z * 1.1,
      bh = c.h * 1.06 + c.z * 0.16;
    sprite('band', bw + bh * 1.6, bh * 1.5, () => bandShape(bw, bh, u));
    g.restore();
  }
  const ink = b.band ? ['#fff6e4', '#ffe08a'] : how === 'ink' ? K.ink : how === 'stand' ? [K.stand, K.cut[1][1]] : cols;
  for (const pass of how === 'stand' ? [0, 1] : [1])
    c.items.forEach((o, i) => {
      const a = age(o.w);
      if (a < 0) return;
      const B = bitOf(o.w.w, c.z, o.c, how, ink[s.mark.has(o.w) ? 1 : 0]),
        X = x + o.x,
        Y = y + o.y;
      if (!B) return;
      if (!pass) {
        /* 立着的字，影子倒在地上 */
        g.save();
        g.globalAlpha *= 0.34 * dim(o.w);
        g.translate(X, Y + c.z * 0.4);
        g.transform(1, 0, -0.5, 0.34, 0, 0);
        const q = c.z / B.z;
        g.scale(q, -q);
        g.drawImage(B.sh, -B.c.width / 2, -B.c.height * 0.5 - B.z * 0.44);
        g.restore();
        return;
      }
      if (how === 'ink') {
        g.save();
        g.globalAlpha *= clamp(a / 0.12) * dim(o.w);
        putBit(B, c.z, X, Y, 0, popStep(a));
        g.restore();
        return;
      }
      g.save();
      g.globalAlpha *= dim(o.w);
      const z = popStep(a),
        r = how === 'cut' ? (rnd(s.seed + i * 3 + k) - 0.5) * 0.07 + jig(s.seed + i, t, 0.006) : 0;
      putBit(B, c.z, X, Y + (how === 'cut' ? (rnd(s.seed + i * 5) - 0.5) * c.z * 0.06 : ((1 - z) * c.z) / 2), r, z);
      g.restore();
    });
  if (b.sheet) {
    g.restore();
    return { w: b.sheet.w * W, h: b.sheet.h * H };
  }
  return { w: b.band ? w + c.z * 2 : w, h: c.h };
}
/* 绕着照片写：字沿着一道笑弧排开。(x, y) 是圆心，r 半径 */
function drawArc(s, words, x, y, r, cols, age, t, size) {
  const u = Math.min(cv.width, cv.height),
    cx = words.some(w => isC(w.w));
  let z = u * 0.135 * size,
    L;
  for (let k = 0; k < 9; k++) {
    g.font = font(z, cx);
    let d = 0;
    L = words.map((w, i) => {
      const q = g.measureText(w.w).width,
        a = d + (i && w.sp ? z * 0.28 : 0);
      d = a + q + z * 0.03;
      return { w, at: a + q / 2, q };
    });
    L.w = d;
    if (d < r * 2.5) break;
    z *= (r * 2.45) / d;
  }
  const R = r + z * 0.3;
  for (const o of L) {
    const a = age(o.w),
      v = Math.PI / 2 - (o.at - L.w / 2) / R;
    if (a < 0) continue;
    putBit(bitOf(o.w.w, z, isC(o.w.w), 'cut', cols[s.mark.has(o.w) ? 1 : 0]), z, x + Math.cos(v) * R, y + Math.sin(v) * R, v - Math.PI / 2 + jig(s.seed + o.at, t, 0.006), popStep(a));
  }
  const w = Math.min(2 * R, L.w) + z;
  return { w, h: (R + z * 0.6) * 2 };
}
/* 一个写着字的气球，轻轻地晃，线垂下去 */
function drawBalloon(s, o, z, x, y, i, a, t) {
  const u = Math.min(cv.width, cv.height),
    K = skinNow(),
    hot = o.ws.some(q => s.mark.has(q.w)),
    cs = [K.cut[0][0], K.cut[0][1], K.plate[1][0], K.cut[1][1], K.paper],
    col = hot ? K.band : cs[(s.seed + i * 2) % cs.length],
    w = Math.max(o.q * 0.62, z * 0.98),
    h = Math.max(w * 0.94, z * 1.02),
    T = t,
    X = x + o.x + Math.sin(T * 1.2 + i * 2) * u * 0.008,
    Y = y + o.y + (i % 2 ? z * 0.24 : -z * 0.12) + Math.sin(T * 1.6 + i) * u * 0.01,
    v = popStep(a);
  g.save();
  g.translate(X, Y);
  g.rotate(Math.sin(T * 1.1 + i) * 0.04);
  g.scale(v, v);
  g.strokeStyle = K.paper + 'cc';
  g.lineWidth = Math.max(1.5, u * 0.0025);
  g.beginPath();
  g.moveTo(0, h);
  g.quadraticCurveTo(z * 0.3, h + z * 0.8, -z * 0.05, h + z * 1.7);
  g.stroke();
  sprite('balloon' + col, w * 2, h * 2 + z * 0.3, () => {
    const P = new Path2D();
    P.ellipse(0, 0, w, h, 0, 0, 7);
    P.moveTo(-z * 0.1, h + z * 0.12);
    P.lineTo(0, h - z * 0.06);
    P.lineTo(z * 0.1, h + z * 0.12);
    castOn(u);
    g.lineWidth = u * 0.012;
    g.strokeStyle = K.rim;
    g.stroke(P);
    castOff();
    g.fillStyle = col;
    g.fill(P);
    const G = g.createRadialGradient(-w * 0.35, -h * 0.45, 0, -w * 0.1, -h * 0.1, w * 1.25);
    G.addColorStop(0, 'rgba(255,255,255,.55)');
    G.addColorStop(0.25, 'rgba(255,255,255,.1)');
    G.addColorStop(1, 'rgba(20,8,10,.28)');
    g.fillStyle = G;
    g.fill(P);
  });
  const ink = isLight(col) ? K.ink[0] : '#fff8ea';
  let q0 = -o.q / 2 + z * 0.36;
  for (const q of o.ws) {
    q0 += q.s;
    putBit(bitOf(q.w.w, z, isC(q.w.w), 'ink', ink), z, q0 + q.q / 2, 0);
    q0 += q.q;
  }
  g.restore();
}
/* 译文：一条小纸 */
function drawTr(s, x, y, mw, t) {
  const u = Math.min(cv.width, cv.height),
    K = skinNow();
  let z = u * (cv.width > cv.height ? 0.044 : 0.048) * Math.min(1.25, S.size);
  g.font = trFont(z);
  const w0 = g.measureText(s.L.tr).width,
    k = Math.min(1, mw / (w0 + z));
  z *= k;
  const w = w0 * k + z * 1.1,
    h = z * 1.62;
  g.save();
  g.translate(x, y);
  g.rotate((rnd(s.seed + 77) - 0.5) * 0.03);
  const a = popStep(t - s.t - 0.12);
  g.scale(a, a);
  sprite('slip', w, h, () => {
    castOn(u * 0.7);
    g.fillStyle = K.paper;
    g.fillRect(-w / 2, -h / 2, w, h);
    castOff();
  });
  g.font = trFont(z);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = K.ink[0];
  g.fillText(s.L.tr, 0, z * 0.04);
  g.restore();
  return h;
}
/* 这一站写的字。first 只画压在主角后面的那个大词 */
function drawWords(s, q, X, t, first) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    o = posOf(s.L),
    now_ = pen.at === s,
    tr_ = !!s.L.tr;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  const cx = X + o.x * W,
    cy = o.y * H,
    mid = q.B[0];
  q.B.forEach((b, k) => {
    if ((b.part === 'key') !== !!first && !now_) return;
    const last = k === q.B.length - 1,
      cut = tr_ && last && !b.sheet ? 0.05 : 0,
      b2 = { ...b, w: b.w * o.s, h: (b.h - cut) * o.s },
      x = cx + (mid.x + (b.x - mid.x) * o.s) * W,
      y = cy + (mid.y + (b.y - cut / 2 - mid.y) * o.s) * H,
      hide = (b.part === 'key') !== !!first;
    let r;
    if (hide) return;
    r = drawBlock(s, b2, x, y, t, k);
    if (!r) return;
    let low = y + r.h / 2;
    if (tr_ && last) {
      const h = u * 0.09,
        ty = Math.min(b.sheet ? y + r.h / 2 - h * 0.1 : low + h * 0.6, H * (q.wide ? 0.95 : 0.83));
      if (t > s.t) drawTr(s, x, ty, Math.max(r.w, W * (q.wide ? 0.42 : 0.84)), t);
      low = Math.max(low, ty + h / 2);
    }
    if (last && !b.sheet && !b.band && !tr_ && ['cut', undefined, 'plate'].includes(b.how)) drawUnder(s, x, y + r.h / 2, r.w, t);
    x0 = Math.min(x0, x - r.w / 2);
    x1 = Math.max(x1, x + r.w / 2);
    y0 = Math.min(y0, y - r.h / 2);
    y1 = Math.max(y1, low);
  });
  if (now_ && x1 > x0) {
    const b = pen.box && pen.box.i === s.L.i ? pen.box : null;
    if (b) {
      x0 = Math.min(x0, b.x);
      y0 = Math.min(y0, b.y);
      x1 = Math.max(x1, b.x + b.w);
      y1 = Math.max(y1, b.y + b.h);
    }
    pen.box = { i: s.L.i, x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: cx + mid.x * W, cy: cy + mid.y * H };
  }
}
/* 开头那一站：歌名和歌手 */
function drawTitle(s, X, t) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    K = skinNow(),
    wide = W > H * 1.05;
  if (!S.ttl) return;
  const A = toks(S.ttl),
    c = fit('TT' + S.ttl, A, W * (wide ? 0.78 : 0.86), H * (wide ? 0.44 : 0.26), 1.1, u * 0.3),
    y = H * (wide ? 0.4 : 0.3);
  c.items.forEach((o, i) => putBit(bitOf(o.w.w, c.z, o.c, 'cut', K.cut[s.sc.pal][i % 3 === 1 ? 1 : 0]), c.z, X + o.x, y + o.y, (rnd(i * 3 + 5) - 0.5) * 0.09 + jig(i, t, 0.008), popStep(t - 0.25 - i * 0.09)));
  if (S.sub) drawTr({ L: { tr: S.sub }, seed: s.seed, t: 0.4 }, X, y + c.h / 2 + u * 0.08, W * 0.8, t);
}
/* 没人唱的一站：唱到过的东西排成一排，跟着拍子蹦 */
function drawRest(s, X, t) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    q = planOf(s),
    wide = q.wide,
    n = Math.min(wide ? 6 : 4, world.cast.length),
    b = pen.beat;
  for (const k of Array.from({ length: n }, (_, i) => i).sort((a, c) => Math.abs(c - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))) {
    const id = world.cast[(s.row * n + k) % world.cast.length],
      mid = 1 - Math.abs(k - (n - 1) / 2) / (n / 2),
      up = Math.abs(Math.sin((b.x + k * 0.5) * Math.PI)),
      wall = s.sc.pl === 'wall',
      /* 墙上没有地，一高一低错开贴在正中；竖屏地方高，贴成两排 */
      h = H * (wide ? (wall ? 0.44 : 0.36) + 0.14 * mid : wall ? 0.27 : 0.19 + 0.07 * mid),
      x = (k - (n - 1) / 2) * (wide ? 0.158 : 0.235),
      p = { id, n: s.row + k },
      fly = q.nowhere || floats(id),
      foot = !fly && !flatCut(p),
      y = wall
        ? H * (wide ? 0.5 + (k % 2 ? 0.11 : -0.09) : k < n / 2 ? 0.34 : 0.65)
        : flatCut(p)
          ? H * 1.01 - h * 0.4
          : fly
            ? q.gy * H - h * 0.75
            : q.gy * H + (k % 2) * u * 0.03;
    putPic(p, X + (wall && !wide ? (k % 2 ? 0.22 : -0.22) : x) * W, y, W * (wide ? 0.25 : wall ? 0.46 : 0.42), h, {
      foot,
      a: t - s.t - k * 0.09,
      up: up * u * 0.035,
      r: (rnd(s.seed + k) - 0.5) * 0.12,
      seed: s.seed + k,
      t
    });
  }
}
/* 现在看得见的几站。大画上同一句会来好几次，只画最近来的那一次 */
function stopsNear(C, t) {
  const A = world.st.filter(s => s.kind !== 'end');
  if (world.kind === 'road') return A.filter(s => Math.abs(s.x - C.x) < 1.25 && Math.abs(s.y - C.y) < 1.1);
  const r = 0.5 / C.z + 0.55,
    M = new Map();
  for (const s of [...A, ...world.spare]) {
    if (Math.abs(s.x - C.x) > r || Math.abs(s.y - C.y) > r) continue;
    const k = s.k || s.kind + s.x + '|' + s.y;
    if (!M.has(k) || t >= s.t - s.lead) M.set(k, s);
  }
  return [...M.values()];
}
/* 镜头在 C 这里看到的画。里面的 x 都按没放大时算，放大在外面统一做 */
function drawStrip(C, t, star) {
  const W = cv.width,
    H = cv.height,
    road = world.kind === 'road',
    A = stopsNear(C, t),
    X = s => W / 2 + (s.x - C.x) * W,
    Q = new Map(A.map(s => [s, s.kind === 'line' ? planOf(s) : null])),
    each = fn => {
      for (const s of A) {
        const y = (s.y - C.y) * H;
        g.save();
        g.translate(0, y);
        fn(s);
        g.restore();
        /* 拖动框也跟着上下挪 */
        if (pen.box && s === pen.at && fn.words) pen.box = { ...pen.box, y: pen.box.y + y, cy: pen.box.cy + y };
      }
    },
    say = s => inPic() && !(pen.hush && s.L === pen.at?.L);
  if (road) {
    drawLand(C.x, C.y, t);
    each(s => drawSet(s, X(s), C.x, t, false));
    drawLight(C.x);
  } else {
    each(s => s.kind === 'line' && drawBack(s, Q.get(s), X(s), t));
    drawDec(C.x, C.y, C.z, t);
  }
  each(s => s.kind === 'line' && drawPics(s, Q.get(s), X(s), t, true));
  each(s => formOf(s) === 'big' && say(s) && drawWords(s, Q.get(s), X(s), t, true));
  each(s => {
    if (s.kind === 'line') {
      drawHalo(s, Q.get(s), X(s), t);
      drawPics(s, Q.get(s), X(s), t, false);
      if (inPic()) drawMarks(s, Q.get(s), X(s), t);
    }
    else if (s.kind === 'rest') drawRest(s, X(s), t);
    /* 纯画面的画报上没有歌名，空出来的地方也摆上东西 */
    else if (pen.mode === 'none' && s.kind === 'title') drawRest({ ...s, pics: [], row: 7 }, X(s), t);
  });
  each(s => drawSet(s, X(s), C.x, t, true));
  if (star) {
    /* 它按画面算，不跟着镜头放大 */
    g.save();
    g.translate(W / 2, H / 2);
    g.scale(1 / C.z, 1 / C.z);
    g.translate(-W / 2, -H / 2);
    drawStar(t, C);
    g.restore();
  }
  each(
    Object.assign(
      s => {
        if (s.kind === 'line') say(s) && drawWords(s, Q.get(s), X(s), t, false);
        else if (s.kind === 'title' && !pen.hush && pen.mode !== 'none') drawTitle(s, X(s), t);
      },
      { words: 1 }
    )
  );
}
/* 隔着镜头的放大看 */
function through(C, fn) {
  const far = pen.far;
  pen.far = C.z < 0.5 ? 0.5 : 1;
  g.save();
  g.translate(cv.width / 2, cv.height / 2);
  g.scale(C.z, C.z);
  g.translate(-cv.width / 2, -cv.height / 2);
  fn();
  g.restore();
  pen.far = far;
}
/* 整张画上的颗粒和四角压暗，把照片、实景和纸捏在一起 */
function bindAll() {
  const W = cv.width,
    H = cv.height;
  g.save();
  g.translate(W / 2, H / 2);
  sprite('bind', W, H, () => {
    const s = g.createRadialGradient(0, 0, Math.min(W, H) * 0.45, 0, 0, Math.hypot(W, H) * 0.56);
    s.addColorStop(0, 'rgba(30,16,8,0)');
    s.addColorStop(1, 'rgba(30,16,8,.3)');
    g.fillStyle = s;
    g.fillRect(-W / 2, -H / 2, W, H);
    g.globalAlpha = 0.4;
    g.fillStyle = paperGrain(g);
    g.fillRect(-W / 2, -H / 2, W, H);
  });
  g.restore();
}
/* 画出第 t 秒 */
function collage(t) {
  const C = camAt(t),
    s = world.st[C.i],
    W = cv.width,
    H = cv.height,
    b = pen.beat;
  pen.at = s;
  if (s.kind === 'end' && world.kind === 'road') {
    drawScroll(s, t);
    bindAll();
    return;
  }
  /* 唱到副歌，跟着鼓点轻轻顶一下 */
  if (s.L && s.L.cho) C.z *= 1 + 0.014 * (b.i % 4 ? 0.3 : 1) * b.p;
  const view = (C, star) => {
    if (world.kind === 'mural') drawWall(C.x, C.y, C.z);
    through(C, () => drawStrip(C, t, star));
  };
  if (C.from && C.k < 1) {
    view(C.from);
    pen.hits = [];
    pen.box = null;
    const next = onSheet('next', () => view(C, true));
    g.globalAlpha = C.k;
    g.drawImage(next, 0, 0);
    g.globalAlpha = 1;
  } else view(C, true);
  /* 拖动用的框要跟着镜头的放大算 */
  if (pen.box) {
    const q = pen.box,
      fx = v => W / 2 + (v - W / 2) * C.z,
      fy = v => H / 2 + (v - H / 2) * C.z;
    pen.box = { ...q, x: fx(q.x), y: fy(q.y), w: q.w * C.z, h: q.h * C.z, cx: fx(q.cx), cy: fy(q.cy) };
  }
  falls(t);
  if (s.kind === 'end') drawBye(t - s.t - 0.8);
  if (!inPic()) rows(t);
  bindAll();
  ahead(C, t);
}
/* 趁现在这一站没事，把后面几站要用的先做好，镜头走过去才不会卡。没在放的时候，把整首歌都做了 */
let idleT = 0;
function ahead(C, t) {
  if (pen.peek || busy) return;
  const s = world.st[C.i];
  if (playing) {
    if (t > s.t + s.tail) warmUp(5, C.i + 1, 4);
    return;
  }
  clearTimeout(idleT);
  const full = spilt(),
    go = () => {
      if (!playing && !busy && !pen.peek && show.length && warmUp(12, C.i, 400) && spilt() === full) idleT = setTimeout(go, 24);
    };
  idleT = setTimeout(go, 120);
}
/* 片尾那句话，a 是出现了多久 */
function drawBye(a) {
  const W = cv.width,
    H = cv.height;
  if (!S.endt || pen.hush) return;
  const c = fit('EN' + S.endt, toks(S.endt), W * 0.7, H * 0.3, 1.1, Math.min(W, H) * 0.2),
    C = skinNow().cut[0];
  c.items.forEach((o, i) => putBit(bitOf(o.w.w, c.z, o.c, 'cut', C[i % 3 === 1 ? 1 : 0]), c.z, W / 2 + o.x, H / 2 + o.y, (rnd(i * 3 + 9) - 0.5) * 0.1 + jig(i, a, 0.008), popStep(a - i * 0.09)));
}
