/* 一整幅画的底子：天、远景、地面。全曲共用一片天，天色跟着镜头慢慢变；
   远景是剪下来的山、树、楼，新的一处像山坡一样从左边斜斜地长出来，叠在上一处前面；
   地面一条接一条连下去。云上在天上，海底在水下，镜头要升上去、潜下来才看得到。
   都按画面宽高的几成算：cx 镜头的横向位置，cy 高低（0 在地面，-1 在云上，1 在水底） */
/* 天色。tint 照在东西上的光，en w 唱到哪些词就是这种天 */
const HOURS = {
  day: { tint: [255, 255, 255], en: 'sun sunny sunshine blue noon day daylight summer', w: '阳光 晴 晴天 晴朗 太阳 蓝天 白云 正午 中午 白天 夏天 盛夏 天亮' },
  dawn: { tint: [255, 226, 196], en: 'morning sunrise dawn', w: '清晨 早晨 黎明 日出 早安 晨光 破晓' },
  dusk: { tint: [246, 200, 184], en: 'sunset dusk evening twilight', w: '黄昏 夕阳 日落 晚霞 傍晚 落日 余晖 秋天 秋风 再见 告别 离别 回忆 从前 往事' },
  night: { tint: [132, 144, 204], en: 'night nights midnight tonight moon moonlight star stars dark dream dreams dreaming', w: '夜 夜晚 夜里 黑夜 今夜 今晚 深夜 晚上 午夜 半夜 凌晨 月亮 月光 月色 星星 星空 星光 银河 流星 梦 梦里 梦见 做梦 失眠 晚安 灯火 霓虹' },
  grey: { tint: [206, 214, 224], en: 'rain rainy raining cloudy fog foggy storm grey gray cold', w: '雨 下雨 大雨 雨天 雨中 淋雨 雨季 细雨 阴天 乌云 雾 大雾 风雨 暴雨 冷' }
};
const HZ = 0.6, /* 地平线在画面的几成，每一处都对到这里 */
  wideNow = () => cv.width > cv.height * 1.05,
  /* 跟前那条地从画面的几成开始 */
  bankTop = () => (wideNow() ? 0.79 : 0.74),
  BANK = 300; /* 那条地有多高，按 1080 算 */
/* 载入 */
const LAND_RAW = {},
  landJobs = {},
  landArt = poolOf(76);
function needPart(k) {
  return (landJobs[k] ??= (async () => {
    try {
      await addScript(`lib/places/${k}.js`);
      const A = window.PLACE_IN[k];
      delete window.PLACE_IN[k];
      LAND_RAW[k] = await Promise.all(
        A.map(async u => {
          const i = new Image();
          i.src = u;
          await i.decode();
          return i;
        })
      );
      paint();
    } catch (e) {
      console.warn('实景没有载入', k, e);
      setTimeout(() => delete landJobs[k], 4000);
    }
  })());
}
const frontOf = id => PLACES[id].front || id,
  needPlace = id => Promise.all([...new Set([id, frontOf(id), ...(PLACES[id].lie === 'down' ? ['sea', 'beach'] : [])])].map(needPart));
/* 做好的成品。要用的原图还没到，先空着 */
function baked(key, parts, make) {
  const lack = parts.filter(k => !LAND_RAW[k]);
  if (lack.length) {
    const job = Promise.all(lack.map(needPart));
    if (pen.warm) pen.warm.left = true;
    else lacks.push(job);
    return null;
  }
  return make_(landArt, key + '|' + skinNow().n, make, areaOf);
}
const sheetOf = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
/* 按现在的颜色调色。id 是哪一处地方，不写就是天。lit 是晚上拍的，先提亮，后面那层夜色再把它压回来 */
function toned(img, lit, id) {
  const K = skinNow(),
    w = img.width,
    h = img.height,
    [a, y] = sheetOf(w, h);
  y.filter = [lit ? 'brightness(1.5)' : '', K.back || ''].join(' ').trim() || 'none';
  y.drawImage(img, 0, 0);
  y.filter = 'none';
  if (K.duo) duoInk(y, a, id ? K.duo.land[hashOf(id) % K.duo.land.length] : K.duo.sky);
  if (K.wash) {
    /* 只染有图的地方 */
    const [m, q] = sheetOf(w, h);
    q.drawImage(img, 0, 0);
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = K.wash[0];
    q.fillRect(0, 0, w, h);
    y.globalCompositeOperation = K.wash[2];
    y.globalAlpha = K.wash[1];
    y.drawImage(m, 0, 0);
    y.globalCompositeOperation = 'source-over';
    y.globalAlpha = 1;
  }
  if (K.dots) inkDots(y, w, h, 7);
  return a;
}
/* 只用两种颜色印：暗的地方印成 c[0]，亮的地方露出纸 c[1]。x 是已经变成灰度的那块 */
function duoInk(x, c, [dark, light]) {
  const [m, q] = sheetOf(c.width, c.height);
  q.drawImage(c, 0, 0);
  for (const [how, col] of [
    ['multiply', light],
    ['lighten', dark]
  ]) {
    x.globalCompositeOperation = how;
    x.fillStyle = col;
    x.fillRect(0, 0, c.width, c.height);
  }
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(m, 0, 0);
  x.globalCompositeOperation = 'source-over';
}
/* 给剪下来的一张垫一道撕开的白边和一点影子。四周要先留出 RIM 那么宽 */
const RIM = 26;
function rimmed(a) {
  /* 白边和影子都是糊的，用小一半的图做，快好几倍 */
  const K = skinNow(),
    w = Math.ceil(a.width / 2),
    h = Math.ceil(a.height / 2),
    [c, x] = sheetOf(a.width, a.height),
    [s, y] = sheetOf(w, h),
    [r, z] = sheetOf(w, h);
  y.drawImage(a, 0, 0, w, h);
  for (let i = 0; i < 14; i++) {
    const v = (i / 14) * Math.PI * 2,
      k = 3 + 1.5 * rnd(i * 3 + a.width);
    z.drawImage(s, Math.cos(v) * k, Math.sin(v) * k);
  }
  z.globalCompositeOperation = 'source-in';
  z.fillStyle = K.rim;
  z.fillRect(0, 0, w, h);
  y.clearRect(0, 0, w, h);
  y.shadowColor = 'rgba(20,14,12,.42)';
  y.shadowBlur = 8;
  y.shadowOffsetY = -2;
  y.shadowOffsetX = -1.5;
  y.drawImage(r, 0, 0);
  x.drawImage(s, 0, 0, a.width, a.height);
  x.drawImage(a, 0, 0);
  return c;
}
/* 忽高忽低的一条线：大的起伏加上撕纸的毛边 */
const rough = (i, s, a, b) => (Math.sin(i * 0.17 + s) + Math.sin(i * 0.071 + s * 2.3)) * a * 0.5 + (rnd(i * 1.7 + s * 31) - 0.5) * b;
/* 一处远景，长 len（按原图算，比照片长就翻着面接下去）。e e2 是左右两头的坡占多宽，0 就不剪 */
function farArt(id, e, e2, len = 1920) {
  e = Math.round(e);
  e2 = Math.round(e2);
  len = Math.round(len);
  return baked(['far', id, e, e2, len].join('|'), [id], () => {
    const { lie, lit } = PLACES[id],
      img = toned(LAND_RAW[id][0], lit, id),
      w = img.width,
      h = img.height,
      [a, x] = sheetOf(len + RIM * 2, h + RIM),
      s = hashOf(id) % 97,
      panel = lie === 'panel',
      top = X => (panel ? RIM + 62 + rough(X / 24, s + 4, 16, 12) : lie === 'grove' ? RIM + 54 + rough((X / 22) * 2.4, s, 54, 20) : 0),
      /* 一头的坡：从下往上第 i 步在哪儿，离边多远。墙和幕布是直直的一道边 */
      slope = (i, d, k) => {
        const q = i / 40;
        return panel ? [d * 0.4 + rough(i, s + k, 14, 12), h + RIM - (h - 62) * q] : [d * q + rough(i, s + k, 10, 9), RIM + h * (1 - Math.pow(ease(q), 0.9)) + rough(i, s + k + 2, 16, 10)];
      },
      L = panel ? e * 0.4 : e,
      R = len - (panel ? e2 * 0.4 : e2);
    if (e)
      for (let i = 0; i <= 40; i++) {
        const [X, Y] = slope(i, e, 0);
        x.lineTo(RIM + X, Y);
      }
    else x.lineTo(0, h + RIM);
    for (let X = e ? L : -RIM; X <= (e2 ? R : len + RIM); X += 22) x.lineTo(RIM + X, top(X));
    if (e2)
      for (let i = 40; i >= 0; i--) {
        const [X, Y] = slope(i, e2, 7);
        x.lineTo(RIM + len - X, Y);
      }
    else x.lineTo(len + RIM * 2, h + RIM);
    x.closePath();
    x.clip();
    for (let n = 0; n * w < len + RIM; n++) {
      x.save();
      x.translate(RIM + (n + (n & 1)) * w, RIM);
      x.scale(n & 1 ? -1 : 1, 1);
      x.drawImage(img, 0, 0);
      x.restore();
    }
    return rimmed(a);
  });
}
/* 一条地。cap 是左边那道慢坡占多宽，0 就是中间接着铺的那几张 */
function bankArt(id, cap, water) {
  return baked(`bank|${id}|${Math.round(cap)}|${water ? 1 : 0}`, [id], () => {
    const img = lastOf(LAND_RAW[id]),
      w = 1920,
      [a, x] = sheetOf(w, BANK + RIM),
      N = 64;
    x.beginPath();
    x.moveTo(0, BANK + RIM);
    /* 左右两头一样高，接起来没有台阶 */
    for (let k = 0; k <= N; k++) {
      const X = (w * k) / N,
        up = cap ? ease(X / cap) : 1;
      x.lineTo(X, RIM + 22 + 14 * Math.cos((k / 32) * Math.PI) + (k % N ? (rnd(k * 1.7) - 0.5) * 13 : 0) + (1 - up) * (BANK - 10));
    }
    x.lineTo(w, BANK + RIM);
    x.closePath();
    x.clip();
    if (water) {
      const G = x.createLinearGradient(0, 0, 0, BANK);
      G.addColorStop(0, '#3f93ad');
      G.addColorStop(1, '#1d6f93');
      x.fillStyle = G;
      x.fillRect(0, 0, w, BANK + RIM);
      x.globalAlpha = 0.5;
      x.drawImage(toned(img, false, id), 0, img.height - 260, w, 260, 0, 0, w, BANK + RIM);
    } else {
      const d = Math.min(BANK, img.height * (PLACES[id].soil || 1));
      x.drawImage(toned(img, false, id), 0, img.height - d, img.width, d, 0, RIM, w, BANK);
    }
    return rimmed(a);
  });
}
/* 一片天。同一种天色有好几片，每一处挑一片；有的风格晚上用自己的 */
const SKY_OF = {
    day: ['day', 'breeze', 'cumulus'],
    dusk: ['dusk', 'pink', 'red', 'blaze', 'anvil'],
    dawn: ['dawn', 'ember'],
    night: ['night', 'cosmos', 'aurora', 'polar'],
    grey: ['grey', 'cumulus']
  },
  skyOf = c => (c.hour === 'night' && styleNow().sky) || (SKY_OF[c.hour] || [c.hour])[(c.seed || 0) % (SKY_OF[c.hour]?.length || 1)];
const skyArt = k => baked('sky|' + k, ['sky_' + k], () => toned(LAND_RAW['sky_' + k][0], SKY_OF.night.includes(k)));
/* 云上、水底：整张铺满，边上化开 */
function deepArt(id) {
  return baked('deep|' + id, [id], () => {
    const c = toned(LAND_RAW[id][0], false, id),
      x = c.getContext('2d'),
      G = x.createLinearGradient(0, 0, 0, c.height),
      soft = PLACES[id].lie === 'up' ? [0.16, 0.8] : [0.14, 1];
    G.addColorStop(0, 'rgba(0,0,0,0)');
    G.addColorStop(soft[0], '#000');
    G.addColorStop(soft[1], '#000');
    G.addColorStop(1, soft[1] < 1 ? 'rgba(0,0,0,0)' : '#000');
    x.globalCompositeOperation = 'destination-in';
    x.fillStyle = G;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  });
}
/* 横着一张接一张铺，隔一张左右翻过来，接缝就看不出来。head 是打头的那一张 */
function tileRow(c, ox, y, w, h, head) {
  for (let n = head ? 0 : Math.floor(-ox / w); ox + n * w < cv.width; n++) {
    const x = ox + n * w;
    if (x + w < 0) continue;
    if (n & 1) {
      g.save();
      g.translate(x + w, 0);
      g.scale(-1, 1);
      g.drawImage(c, 0, y, w + 1, h);
      g.restore();
    } else g.drawImage(!n && head ? head : c, x, y, w + 1, h);
  }
}
/* 画上的 x 处，有多少已经是 c 这一幕的天色了：两处交界前后一屏，慢慢染过去。一屏里左右两边可以是两种天 */
const turnAt = (c, x) => (c.edge ? ease((x - c.x0 + 0.5) / 1) : 1);
function drawSky(cx, cy, t) {
  const W = cv.width,
    H = cv.height,
    h = H * 1.16,
    w = (h * 1600) / 900,
    y = -H * 0.3 - cy * H * 0.26;
  let last = '';
  world.sc.forEach((c, i, A) => {
    const id = skyOf(c),
      n = A[i + 1],
      a = turnAt(c, cx - 0.5),
      b = turnAt(c, cx + 0.5);
    /* 还没到的、已经全换掉的、和上一片一样的，不用画 */
    if (b <= 0 || (n && skyOf(n) !== id && turnAt(n, cx - 0.5) >= 1) || id === last) return;
    last = id;
    const s = skyArt(id),
      put = () => (s ? tileRow(s, pen.flat ? -cx * W : -cx * W * 0.07 - t * W * 0.0025 - w, y, w, h) : ((g.fillStyle = skinNow().paper), g.fillRect(0, 0, W, H)));
    if (a >= 1) return put();
    const m = onSheet('sky', () => {
      put();
      const G = g.createLinearGradient(0, 0, W, 0);
      for (let k = 0; k <= 6; k++) G.addColorStop(k / 6, `rgba(0,0,0,${turnAt(c, cx - 0.5 + k / 6).toFixed(3)})`);
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = G;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
    });
    g.drawImage(m, 0, 0);
  });
}
/* 照在地上、东西上的光，跟着天色一路变 */
function drawLight(cx) {
  const at = x => {
      let v = [255, 255, 255];
      for (const c of world.sc) {
        const a = turnAt(c, x),
          q = HOURS[c.hour].tint;
        if (a > 0) v = v.map((p, k) => p + (q[k] - p) * a);
      }
      return v;
    },
    G = g.createLinearGradient(0, 0, cv.width, 0),
    V = Array.from({ length: 5 }, (_, k) => at(cx - 0.5 + k / 4));
  if (V.flat().every(p => p > 252)) return;
  V.forEach((v, k) => G.addColorStop(k / 4, `rgb(${v.map(Math.round).join()})`));
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = G;
  g.fillRect(0, 0, cv.width, cv.height);
  g.restore();
}
/* 远景离镜头多远：走过去的时候比地面慢一点；到了以后几乎不动，只轻轻挪；要走了再跟着地面一起退出去 */
function awayOf(c, cx, roam) {
  const soft = v => (v > 0.2 ? v : v < -0.2 ? 0 : ((v + 0.2) * (v + 0.2)) / 0.8),
    v = c.xa - cx;
  return soft(v) * 0.86 + (clamp(v, c.xa - c.xb, 0) * roam) / (c.xb - c.xa + 0.01) - soft(cx - c.xb - 0.1) * 0.9;
}
/* 自己的照片、视频：铺满，左边化开，接在上一处后面 */
function drawOwn(c, cx) {
  const W = cv.width,
    H = cv.height,
    m = MEDIA[c.pl],
    k = Math.max((W * 1.34) / m.w, (H * 1.06) / m.h),
    w = m.w * k,
    h = m.h * k,
    x = -W * 0.2 + awayOf(c, cx, Math.min(0.3, (w - W * 1.2) / W)) * W,
    put = () => {
      g.filter = skinNow().pic || 'none';
      g.drawImage(pic(m), x, (H - h) * 0.45, w, h);
      g.filter = 'none';
    };
  if (!c.edge || x + W * 0.2 <= 0) return put();
  const a = onSheet('own', () => {
    put();
    const G = g.createLinearGradient(x, 0, x + W * 0.5, 0);
    G.addColorStop(0, 'rgba(0,0,0,0)');
    G.addColorStop(1, '#000');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = G;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  });
  g.drawImage(a, 0, 0);
}
/* 走到 cx、高低 cy 时看到的天地 */
function drawLand(cx, cy, t) {
  const W = cv.width,
    H = cv.height,
    wide = wideNow(),
    k = (H * 1.04) / 1080,
    w = 1920 * k,
    z = Math.max(1, (W * 1.36) / w),
    dy = -cy * H,
    seen = world.land.filter((c, i, A) => c.x0 < cx + 1.1 && (!A[i + 1] || A[i + 1].x0 > cx - 1.6));
  drawSky(cx, cy, t);
  if (cy > -0.95)
    for (const c of seen) {
      if (MEDIA[c.pl]) {
        g.save();
        g.translate(0, dy);
        drawOwn(c, cx);
        g.restore();
        continue;
      }
      const q = k * z,
        n = world.land[world.land.indexOf(c) + 1],
        e = ((wide ? 0.5 : 0.62) * W) / q,
        lead = wide ? 0.22 : 0.3,
        roam = c.xb > c.xa ? 0.35 : 0,
        /* 比一屏宽，右头那道坡平时看不到；整幅铺开时，从这里一直铺到下一处 */
        len = ((pen.flat ? (n ? n.x0 + 0.4 : c.xb + 1.2) - c.xa + 0.5 : 1.45 + roam) + lead) * (W / q),
        a = farArt(c.pl, c.edge ? e : 0, n ? e * 0.8 : 0, len);
      if (!a) continue;
      const x = W * (pen.flat ? -lead + c.xa - cx : awayOf(c, cx, roam) - lead),
        /* 底边不够低的，往下坐到跟前那条地后面 */
        y = Math.max(HZ * H - PLACE_PICS[c.pl].hy * q, H * (bankTop() + 0.06) - PLACE_PICS[c.pl].h * q) + dy * 0.94;
      if (x < W) g.drawImage(a, x - RIM * q, y - RIM * q, a.width * q, a.height * q);
    }
  /* 云，在天上 */
  for (const c of world.sc) {
    const P = PLACES[c.pl];
    if (P?.lie !== 'up' || cy > -0.02) continue;
    const a = deepArt(c.pl),
      q = (H * 1.5) / 1280;
    if (a) tileRow(a, -cx * W * (pen.flat ? 1 : 0.5), (-1.02 - cy) * H - H * 0.18, 1920 * q, H * 1.5);
    break;
  }
  if (cy < -0.9) return;
  /* 跟前的地 */
  const top = H * bankTop() - RIM * k + dy,
    bw = w * (wide ? 1 : 1.2),
    bh = (BANK + RIM) * k * (wide ? 1 : 1.2);
  for (const c of seen) {
    if (MEDIA[c.pl]) continue;
    const id = c.water ? 'sea' : frontOf(c.pl),
      cap = c.edge ? (0.62 * W * 1920) / bw : 0,
      a = bankArt(id, 0, c.water),
      head = cap ? bankArt(id, cap, c.water) : a,
      x = W / 2 + (c.x0 - 0.36 - cx) * W;
    if (!a || !head) continue;
    /* 地底下 */
    if (cy > 0.02) {
      const q = new Path2D(),
        y = top + bh - 3,
        /* 从水里往外走，土坡往后让一让，别挡着水底 */
        xs = c.water ? x : x + W * 0.5 * clamp(cy);
      q.moveTo(W + 9, y);
      if (c.edge) for (let i = 0; i <= 20; i++) q.lineTo(xs - (i / 20) * W * 0.3 + rough(i, 3, 8, 12), y + (i / 20) * H * 1.3);
      else q.lineTo(-9, y), q.lineTo(-9, H * 3);
      q.lineTo(W + 9, H * 3);
      const G = g.createLinearGradient(0, y, 0, y + H * 0.8);
      if (c.water) {
        G.addColorStop(0, '#1d6f93');
        G.addColorStop(0.5, '#135a80');
        G.addColorStop(1, '#0d4a6e');
      } else {
        G.addColorStop(0, '#5b4634');
        G.addColorStop(1, '#2c211b');
      }
      g.fillStyle = G;
      g.fill(q);
      if (c.water) {
        const b = deepArt(c.c.pl);
        g.save();
        g.clip(q);
        const s = (H * 1.16) / b?.height;
        if (b) tileRow(b, W / 2 + (c.xa - 1.2 - cx) * W * (pen.flat ? 1 : 0.9), (1.02 - cy) * H - H * 0.08, b.width * s, H * 1.16);
        g.restore();
      }
    }
    tileRow(a, c.edge ? x : x - Math.ceil(x / bw + 2) * bw * (x > 0 ? 1 : 0), top, bw, bh, c.edge ? head : null);
  }
}
/* 整首歌要用到的照片和实景，导出前等它们都到齐 */
function needWorld() {
  const things = new Set([...world.cast, world.star?.id, ...[...world.dec, ...world.st.flatMap(s => [...s.pics, ...s.set])].map(p => p.id)]);
  return Promise.all([
    ...[...new Set([...world.sc, ...world.land].map(c => c.pl))].filter(id => PLACES[id]).map(needPlace),
    ...(world.kind === 'mural' ? [wallPart(), ...world.st.flatMap(s => (s.back?.kind === 'view' ? [s.back.pl, 'sky_' + viewSky(s.back.pl)] : []))].filter(Boolean).map(needPart) : [...new Set(world.sc.map(skyOf))].map(k => needPart('sky_' + k))),
    ...[...things, ...world.st.map(s => actOf(s)?.p?.id)].filter(hasCut).map(needCut),
    /* 逐词出现的字用它们的纹路剪 */
    ...(S.mode === 'word' ? [WALL_PICS.plaster, WALL_PICS.damask].map(w => needPart(w[0])) : [])
  ]);
}
