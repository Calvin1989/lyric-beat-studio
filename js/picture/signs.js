/* 能写字的东西，还有一路牵过去的线。都是画出来的剪纸，不用照片。
   per 为真的一个词一块（路牌、车票），不然一整句写在一张上（黑板、日历）；re 唱到哪些词用它；
   size 横屏、竖屏各占多大 [宽, 高]，box 字写在哪一块 [宽占几成, 高占几成, 往右挪, 往下挪]，ink 字的颜色 [平常, 重点]；
   draw 画在 (0,0) 正中。想加一种，照着写一条 */
const isDuo = () => !!skinNow().duo,
  /* 套色印刷只有几种油墨，别的颜色都换成它自己的 */
  dye = (c, k = 'band') => (isDuo() ? skinNow()[k] : c),
  boxPath = (w, h, r = 0) => {
    const P = new Path2D();
    P.roundRect(-w / 2, -h / 2, w, h, r);
    return P;
  },
  /* 带白边和影子的一块，返回里面那块的形状 */
  cardOn = (P, fill, u, rim = skinNow().rim) => {
    castOn(u);
    g.strokeStyle = rim;
    g.lineJoin = 'round';
    g.lineWidth = u * 0.014;
    g.stroke(P);
    castOff();
    g.fillStyle = fill;
    g.fill(P);
    return P;
  },
  woodIn = (P, c, w, h) => {
    g.fillStyle = c;
    g.fill(P);
    g.save();
    g.clip(P);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = i % 2 ? 'rgba(40,20,6,.22)' : 'rgba(255,230,180,.14)';
      g.lineWidth = 1 + rnd(i) * 3;
      const y = -h / 2 + rnd(i + 40) * h;
      g.beginPath();
      g.moveTo(-w / 2, y);
      g.bezierCurveTo(-w / 6, y + (rnd(i + 7) - 0.5) * h * 0.12, w / 6, y + (rnd(i + 9) - 0.5) * h * 0.12, w / 2, y + (rnd(i + 5) - 0.5) * h * 0.06);
      g.stroke();
    }
    g.restore();
  },
  /* 两头撕得毛毛的一条 */
  stripPath = (w, h, sd, j) => {
    const P = new Path2D(),
      n = 7;
    for (let i = 0; i <= n; i++) P.lineTo(-w / 2 + ((i % 2) + 0.4 * rnd(sd + i)) * j, -h / 2 + (i / n) * h);
    for (let i = n; i >= 0; i--) P.lineTo(w / 2 - ((i % 2) + 0.4 * rnd(sd + i + 9)) * j, -h / 2 + (i / n) * h);
    P.closePath();
    return P;
  },
  dots_ = (A, r, c) => {
    g.fillStyle = c;
    for (const [x, y] of A) disc(x, y, r);
  };
const WHITE = '#fff8ea',
  SIGNS = {
    road: {
      n: '路牌',
      per: 1,
      re: /[路街]|方向|远方|城市|回家|地址|附近|\b(road|street|way|ways|highway|town|city|home|avenue)\b/i,
      ink: () => [WHITE, '#ffe08a'],
      draw(w, h, u, sd) {
        const d = sd % 2 ? -1 : 1,
          P = new Path2D(),
          W = w * 0.5 + h * 0.1,
          H = h * 0.5;
        /* 后面一根杆子 */
        cardOn(boxPath(h * 0.16, h * 2.1), '#8b8f92', u);
        for (const [x, y] of [[-W, -H], [W, -H], [W + h * 0.42, 0], [W, H], [-W, H]]) P.lineTo(x * d, y);
        P.closePath();
        cardOn(P, dye(['#1f6b4f', '#2a5a9c'][sd % 3 ? 0 : 1]), u);
        g.strokeStyle = WHITE;
        g.lineWidth = h * 0.045;
        g.save();
        g.scale(0.94, 0.84);
        g.stroke(P);
        g.restore();
        grainIn(P);
      }
    },
    ticket: {
      n: '车票',
      per: 1,
      re: /票|车站|月台|列车|火车|出发|离开|再见|告别|旅行|机场|\b(ticket|train|leave|leaving|goodbye|depart|trip|travel|journey|plane)\b/i,
      ink: K => K.ink,
      draw(w, h, u, sd) {
        const P = new Path2D(),
          W = w / 2 + h * 0.3,
          H = h * 0.56,
          r = h * 0.15;
        P.moveTo(-W, -H);
        P.lineTo(W, -H);
        P.lineTo(W, -r);
        P.arc(W, 0, r, -Math.PI / 2, Math.PI / 2, true);
        P.lineTo(W, H);
        P.lineTo(-W, H);
        P.lineTo(-W, r);
        P.arc(-W, 0, r, Math.PI / 2, -Math.PI / 2, true);
        P.closePath();
        cardOn(P, sd % 2 ? skinNow().paper : dye('#f3c9a0', 'paper'), u);
        g.strokeStyle = skinNow().ink[1];
        g.lineWidth = h * 0.03;
        g.strokeRect(-W + h * 0.24, -H + h * 0.11, W * 2 - h * 0.48, H * 2 - h * 0.22);
        g.setLineDash([h * 0.06, h * 0.06]);
        g.beginPath();
        g.moveTo(-W + h * 0.3, -H);
        g.lineTo(-W + h * 0.3, H);
        g.stroke();
        g.setLineDash([]);
        grainIn(P);
      }
    },
    bubble: {
      n: '对话气泡',
      per: 1,
      re: /[说问讲喊答骂]|告诉|聊天|开口|一句话|\b(say|said|says|tell|told|talk|talking|ask|asked|speak|call|calling|words?|answer)\b/i,
      ink: K => K.ink,
      draw(w, h, u, sd) {
        const d = sd % 2 ? -1 : 1,
          P = new Path2D(),
          W = w / 2 + h * 0.12,
          H = h * 0.56;
        P.moveTo(d * W * 0.3, H * 0.9);
        P.lineTo(d * (W * 0.3 + h * 0.55), H * 0.9);
        P.lineTo(d * (W * 0.3 + h * 0.5), H + h * 0.34);
        P.closePath();
        P.ellipse(0, 0, W * 1.06, H * 1.06, 0, 0, 7);
        castOn(u);
        g.fillStyle = g.strokeStyle = skinNow().ink[0];
        g.lineWidth = h * 0.09;
        g.lineJoin = 'round';
        g.stroke(P);
        castOff();
        g.fillStyle = isDuo() ? skinNow().paper : ['#fffdf6', skinNow().paper, '#ffe9a6'][sd % 3];
        g.fill(P);
        grainIn(P);
      }
    },
    tag: {
      n: '吊牌',
      per: 1,
      re: /[买卖价]|礼物|名字|标签|属于|珍贵|\b(name|price|gift|buy|sell|worth|belong|mine)\b/i,
      ink: K => K.ink,
      draw(w, h, u) {
        const P = new Path2D(),
          W = w / 2 + h * 0.1,
          H = h * 0.54,
          x = -W - h * 0.42;
        for (const [a, b] of [[x, -H * 0.42], [-W, -H], [W, -H], [W, H], [-W, H], [x, H * 0.42]]) P.lineTo(a, b);
        P.closePath();
        cardOn(P, dye('#d9b384', 'paper'), u);
        grainIn(P);
        dots_([[x + h * 0.22, 0]], h * 0.12, skinNow().rim);
        dots_([[x + h * 0.22, 0]], h * 0.065, '#3a2a20');
        g.strokeStyle = skinNow().band;
        g.lineWidth = h * 0.045;
        g.beginPath();
        g.moveTo(x + h * 0.22, 0);
        g.quadraticCurveTo(x - h * 0.3, -h * 0.1, x - h * 0.35, -h * 0.75);
        g.stroke();
      }
    },
    licence: {
      n: '车牌',
      per: 1,
      re: /开车|赛车|汽车|车窗|车轮|[驾行飞]驶|速度|兜风|加油|引擎|\b(car|cars|drive|driving|ride|riding|speed|fast|faster|wheel|engine)\b/i,
      ink: () => [WHITE, '#ffe08a'],
      draw(w, h, u) {
        const P = cardOn(boxPath(w + h * 0.3, h * 1.08, h * 0.14), dye('#1f4f9c'), u);
        g.strokeStyle = WHITE;
        g.lineWidth = h * 0.05;
        g.stroke(boxPath(w + h * 0.14, h * 0.92, h * 0.1));
        dots_([[-w * 0.3, -h * 0.41], [w * 0.3, -h * 0.41], [-w * 0.3, h * 0.41], [w * 0.3, h * 0.41]], h * 0.035, '#dfe6ee');
        grainIn(P);
      }
    },
    strip: {
      n: '胶带',
      per: 1,
      re: /沉默|闭嘴|别说|不说|不语|封[住口]|无言|粘|修补|\b(silence|silent|quiet|shut|fix|hush|speechless)\b/i,
      ink: () => ['#2b211b', dye('#a5302c')],
      draw(w, h, u, sd) {
        const P = stripPath(w + h * 0.9, h * 1.04, sd, h * 0.1);
        castOn(u * 0.7);
        g.fillStyle = isDuo() ? skinNow().cut[1][1] : ['#dfae4e', '#e7d7ae', '#c9b28a'][sd % 3];
        g.fill(P);
        castOff();
        g.save();
        g.clip(P);
        for (let i = 0; i < 12; i++) {
          g.fillStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(70,40,10,.07)';
          g.fillRect(-w + rnd(sd + i) * w * 2, -h, h * (0.05 + 0.2 * rnd(i)), h * 2);
        }
        g.restore();
        grainIn(P);
      }
    },
    neon: {
      n: '霓虹灯牌',
      per: 1,
      re: /[夜灯]|霓虹|今晚|闪|酒吧|俱乐部|\b(night|tonight|neon|club|bar|lights?|open|party|midnight)\b/i,
      ink: () => ['#fff6d8', '#ffd9f0'],
      draw(w, h, u, sd) {
        const P = cardOn(boxPath(w + h * 0.24, h * 1.16, h * 0.2), '#1b1626', u),
          c = isDuo() ? skinNow().cut[1][1] : ['#ff5fa2', '#4fe3e0', '#ffc94a'][sd % 3];
        grainIn(P);
        g.strokeStyle = c;
        g.shadowColor = c;
        g.shadowBlur = h * 0.35;
        g.lineWidth = h * 0.06;
        for (let i = 0; i < 2; i++) g.stroke(boxPath(w + h * 0.04, h * 0.94, h * 0.16));
        g.shadowBlur = 0;
        g.shadowColor = 'transparent';
        g.strokeStyle = '#ffffffb0';
        g.lineWidth = h * 0.016;
        g.stroke(boxPath(w + h * 0.04, h * 0.94, h * 0.16));
      }
    },
    memo: {
      n: '便利贴',
      per: 1,
      re: /[记忘]|提醒|待办|别忘|明天|计划|想要|需要|\b(remember|forget|need|want|tomorrow|plan|note|remind)\b/i,
      lh: 1.95,
      ink: K => K.ink,
      draw(w, h, u, sd) {
        const H = h * 1.34,
          P = boxPath(w + h * 0.16, H);
        castOn(u * 1.2);
        g.fillStyle = isDuo() ? skinNow().cut[1][1] : ['#ffe17a', '#f9b8c4', '#b9e0c8', '#bcd7f0'][sd % 4];
        g.fill(P);
        castOff();
        g.save();
        g.clip(P);
        g.fillStyle = 'rgba(0,0,0,.07)';
        g.fillRect(-w, -H / 2, w * 2, H * 0.17);
        g.restore();
        grainIn(P);
      }
    },
    postage: {
      n: '邮票',
      per: 1,
      re: /[寄邮]|信纸|写信|来信|想念|思念|\b(letter|letters|mail|send|sent|miss|missing|postcard)\b/i,
      lh: 2,
      ink: K => [K.paper, '#ffe08a'],
      draw(w, h, u, sd) {
        const W = w + h * 0.34,
          H = h * 1.36,
          P = new Path2D(),
          r = h * 0.07,
          nx = Math.max(3, Math.round(W / (r * 3.2))),
          ny = Math.max(3, Math.round(H / (r * 3.2)));
        P.rect(-W / 2, -H / 2, W, H);
        for (let i = 0; i <= nx; i++) for (const y of [-H / 2, H / 2]) (P.moveTo(-W / 2 + (i / nx) * W + r, y), P.arc(-W / 2 + (i / nx) * W, y, r, 0, 7));
        for (let i = 0; i <= ny; i++) for (const x of [-W / 2, W / 2]) (P.moveTo(x + r, -H / 2 + (i / ny) * H), P.arc(x, -H / 2 + (i / ny) * H, r, 0, 7));
        castOn(u);
        g.fillStyle = skinNow().rim;
        g.fill(P);
        castOff();
        g.fillStyle = [skinNow().band, skinNow().cut[0][1], skinNow().ink[0]].filter(c => !isLight(c))[sd % 2];
        g.fillRect(-W / 2 + h * 0.14, -H / 2 + h * 0.14, W - h * 0.28, H - h * 0.28);
        grainIn(P);
      }
    },
    board: {
      n: '黑板',
      re: /[学课教]|老师|毕业|考试|答案|公式|规则|同学|\b(school|teach|learn|learned|lesson|rules?|class|answer)\b/i,
      size: [[0.56, 0.62], [0.9, 0.36]],
      box: [0.82, 0.66, 0, -0.01],
      ink: () => ['#f4f1e4', '#ffe38a'],
      draw(w, h, u, sd) {
        const e = Math.min(w, h) * 0.055,
          P = cardOn(boxPath(w, h, e * 0.3), '#8a5a2e', u);
        woodIn(P, '#8f5f33', w, h);
        g.fillStyle = dye('#24483c', 'band');
        g.fillRect(-w / 2 + e, -h / 2 + e, w - e * 2, h - e * 2);
        g.save();
        g.beginPath();
        g.rect(-w / 2 + e, -h / 2 + e, w - e * 2, h - e * 2);
        g.clip();
        g.globalAlpha *= 0.1;
        g.strokeStyle = '#fff';
        for (let i = 0; i < 9; i++) {
          g.lineWidth = h * (0.05 + 0.09 * rnd(sd + i));
          g.beginPath();
          g.moveTo((rnd(sd + i * 3) - 0.5) * w, (rnd(sd + i * 5) - 0.5) * h);
          g.quadraticCurveTo((rnd(sd + i) - 0.5) * w, (rnd(sd + i * 7) - 0.5) * h, (rnd(sd + i * 9) - 0.5) * w, (rnd(sd + i * 2) - 0.5) * h);
          g.stroke();
        }
        g.restore();
        /* 粉笔和板擦 */
        g.fillStyle = '#f5f0e2';
        g.fillRect(w * 0.16, h / 2 - e * 1.35, w * 0.09, e * 0.42);
        g.fillStyle = '#ffc9c9';
        g.fillRect(w * 0.27, h / 2 - e * 1.35, w * 0.06, e * 0.42);
        g.fillStyle = '#3b2b20';
        g.fillRect(w * 0.36, h / 2 - e * 1.7, w * 0.08, e * 0.8);
      }
    },
    calendar: {
      n: '日历',
      re: /[今明昨那每一天]天|日子|年|后来|周末|生日|夏天|冬天|春天|秋天|\b(day|days|today|yesterday|tomorrow|year|years|week|month|summer|winter|spring|monday|sunday|friday|saturday|birthday)\b/i,
      size: [[0.42, 0.74], [0.74, 0.38]],
      box: [0.82, 0.56, 0, 0.1],
      ink: K => K.ink,
      draw(w, h, u, sd) {
        for (let i = 3; i > 0; i--) {
          g.fillStyle = darker(skinNow().paper, 0.8 + 0.05 * i);
          g.fillRect(-w / 2 + i * u * 0.004, -h / 2 + i * u * 0.007, w, h);
        }
        const P = cardOn(boxPath(w, h, u * 0.006), skinNow().paper, u);
        g.fillStyle = skinNow().band;
        g.fillRect(-w / 2, -h / 2, w, h * 0.2);
        g.fillStyle = WHITE;
        for (let i = 0; i < 7; i++) g.fillRect(-w * 0.38 + i * w * 0.118, -h * 0.4, w * 0.06, h * 0.026);
        /* 线圈 */
        for (let i = 0; i < 2; i++) {
          const x = (i ? 1 : -1) * w * 0.28;
          dots_([[x, -h * 0.46]], h * 0.02, '#2b211b');
          g.strokeStyle = '#d8d8d4';
          g.lineWidth = h * 0.02;
          g.beginPath();
          g.moveTo(x, -h * 0.46);
          g.lineTo(x, -h * 0.56);
          g.stroke();
        }
        g.strokeStyle = skinNow().ink[0] + '33';
        g.lineWidth = Math.max(1, u * 0.0015);
        for (let i = 0; i < 4; i++) g.strokeRect(-w * 0.44, h * 0.42 - i * h * 0.001, w * 0.88, 0.01);
        /* 翘起来的一角 */
        const c = Math.min(w, h) * 0.13;
        g.fillStyle = darker(skinNow().paper, 0.78);
        g.beginPath();
        g.moveTo(w / 2 - c, h / 2);
        g.lineTo(w / 2, h / 2 - c);
        g.lineTo(w / 2 - c, h / 2 - c);
        g.fill();
        grainIn(P);
      }
    },
    polaroid: {
      n: '拍立得',
      re: /照片|相片|样子|模样|笑容|微笑|看见|镜头|回忆|画面|背影|\b(photo|picture|pictures|smile|face|memory|memories|see|seen|look|looked)\b/i,
      size: [[0.44, 0.8], [0.72, 0.42]],
      box: [0.76, 0.56, 0, -0.07],
      ink: () => ['#fff6e2', '#ffe08a'],
      draw(w, h, u, sd) {
        const P = cardOn(boxPath(w, h, u * 0.006), '#fbf8ef', u * 1.2),
          m = w * 0.065,
          H = h * 0.76,
          y = -h / 2 + m;
        const G = g.createLinearGradient(0, y, 0, y + H),
          [a, b, c] = isDuo() ? [skinNow().band, skinNow().cut[0][1], skinNow().band] : [['#2e4a66', '#c0705a', '#3a2f3c'], ['#27324f', '#8a5a86', '#1e2236'], ['#375a4c', '#c79a55', '#2c3a30']][sd % 3];
        G.addColorStop(0, a);
        G.addColorStop(0.62, b);
        G.addColorStop(0.64, c);
        G.addColorStop(1, darker(c, 0.7));
        g.fillStyle = G;
        g.fillRect(-w / 2 + m, y, w - m * 2, H);
        g.fillStyle = 'rgba(255,240,200,.55)';
        disc(w * (sd % 2 ? 0.2 : -0.2), y + H * 0.48, w * 0.07);
        /* 远处的山 */
        g.fillStyle = darker(c, 0.85);
        g.beginPath();
        g.moveTo(-w / 2 + m, y + H * 0.64);
        for (let i = 0; i <= 8; i++) g.lineTo(-w / 2 + m + ((w - m * 2) * i) / 8, y + H * (0.64 - 0.11 * rnd(sd + i * 3)));
        g.lineTo(w / 2 - m, y + H * 0.66);
        g.fill();
        g.strokeStyle = skinNow().ink[0] + '66';
        g.lineWidth = u * 0.003;
        g.beginPath();
        for (let i = 0; i <= 30; i++) g.lineTo(-w * 0.26 + i * w * 0.014, h * 0.4 + Math.sin(i * 1.3 + sd) * h * 0.012);
        g.stroke();
        grainIn(P);
      }
    },
    cassette: {
      n: '磁带',
      re: /[歌唱听曲]|旋律|音乐|录音|播放|\b(song|songs|sing|singing|music|melody|play|playing|radio|listen|tape|record)\b/i,
      size: [[0.56, 0.62], [0.9, 0.34]],
      box: [0.78, 0.36, 0, -0.17],
      ink: K => K.ink,
      draw(w, h, u, sd) {
        const P = cardOn(boxPath(w, h, h * 0.05), isDuo() ? skinNow().band : ['#2b2b30', '#e8dcc0', '#3c5a78'][sd % 3], u);
        g.fillStyle = skinNow().paper;
        g.fill(boxPath2(-w * 0.43, -h * 0.41, w * 0.86, h * 0.66, h * 0.03));
        g.fillStyle = skinNow().band;
        g.fillRect(-w * 0.43, h * 0.02, w * 0.86, h * 0.045);
        g.fillStyle = skinNow().cut[0][1];
        g.fillRect(-w * 0.43, h * 0.085, w * 0.86, h * 0.025);
        /* 两个转轮 */
        g.fillStyle = '#1c1a1c';
        g.fill(boxPath2(-w * 0.25, h * 0.07, w * 0.5, h * 0.2, h * 0.09));
        for (const x of [-w * 0.155, w * 0.155]) {
          dots_([[x, h * 0.17]], h * 0.075, '#f0ece0');
          g.fillStyle = '#1c1a1c';
          for (let i = 0; i < 6; i++) disc(x + Math.cos(i * 1.047) * h * 0.05, h * 0.17 + Math.sin(i * 1.047) * h * 0.05, h * 0.014);
          disc(x, h * 0.17, h * 0.022);
        }
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.beginPath();
        g.moveTo(-w * 0.3, h / 2);
        g.lineTo(-w * 0.25, h * 0.34);
        g.lineTo(w * 0.25, h * 0.34);
        g.lineTo(w * 0.3, h / 2);
        g.fill();
        grainIn(P);
      }
    },
    lightbox: {
      n: '影院灯箱',
      re: /电影|上映|主角|舞台|表演|观众|落幕|结局|配角|明星|\b(movie|movies|show|star|stage|screen|scene|act|famous|ending|hollywood)\b/i,
      size: [[0.6, 0.58], [0.92, 0.34]],
      box: [0.8, 0.66, 0, 0],
      ink: () => ['#1d1a1e', '#b3201f'],
      draw(w, h, u) {
        const P = cardOn(boxPath(w, h, u * 0.012), skinNow().band, u),
          e = Math.min(w, h) * 0.085;
        grainIn(P);
        const G = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.6);
        G.addColorStop(0, '#fffbe9');
        G.addColorStop(1, '#f3e1ae');
        g.fillStyle = G;
        g.fillRect(-w / 2 + e, -h / 2 + e, w - e * 2, h - e * 2);
        g.fillStyle = 'rgba(40,30,20,.3)';
        for (const y of [-1, 1]) g.fillRect(-w / 2 + e, (y * (h - e * 2)) / 6, w - e * 2, Math.max(2, h * 0.008));
        const nx = Math.round(w / (e * 1.25)),
          ny = Math.round(h / (e * 1.25)),
          A = [];
        for (let i = 0; i <= nx; i++) for (const y of [-1, 1]) A.push([-w / 2 + e / 2 + ((w - e) * i) / nx, (y * (h - e)) / 2]);
        for (let i = 1; i < ny; i++) for (const x of [-1, 1]) A.push([(x * (w - e)) / 2, -h / 2 + e / 2 + ((h - e) * i) / ny]);
        g.shadowColor = '#ffdf8a';
        g.shadowBlur = e * 0.7;
        dots_(A, e * 0.23, '#fff3c4');
        g.shadowBlur = 0;
        g.shadowColor = 'transparent';
      }
    },
    news: {
      n: '报纸头条',
      re: /世界|新闻|他们说|全城|谣言|传说|消息|真相|所有人|\b(world|news|they say|everybody|everyone|people|truth|rumou?rs?|headline)\b/i,
      size: [[0.5, 0.8], [0.84, 0.42]],
      box: [0.86, 0.36, 0, -0.12],
      ink: K => ['#211d1b', dye('#b3201f', 'band')],
      draw(w, h, u, sd) {
        const P = tornOf(w / 2, h / 2, sd, u * 0.006);
        cardOn(P, '#efe7d3', u);
        g.save();
        g.clip(P);
        g.fillStyle = '#211d1b';
        g.fillRect(-w * 0.44, -h * 0.43, w * 0.88, h * 0.008);
        for (let i = 0; i < 9; i++) g.fillRect(-w * 0.3 + i * w * 0.068, -h * 0.405, w * 0.048, h * 0.05);
        g.fillRect(-w * 0.44, -h * 0.335, w * 0.88, h * 0.012);
        g.globalAlpha *= 0.5;
        for (let c = 0; c < 3; c++) for (let i = 0; i < 12; i++) g.fillRect(-w * 0.44 + c * w * 0.3, h * (0.11 + i * 0.032), w * (0.26 - (i % 5 === 4 ? 0.1 : 0)), h * 0.012);
        g.restore();
        grainIn(P);
      }
    },
    slate: {
      n: '场记板',
      re: /故事|开始|重来|再来|从头|剧本|剧情|角色|停止|\b(story|stories|start|starting|begin|again|action|cut|scene|over)\b/i,
      size: [[0.54, 0.72], [0.9, 0.38]],
      box: [0.84, 0.5, 0, 0.1],
      ink: () => ['#f7f2e4', '#ffd25c'],
      draw(w, h, u) {
        const P = cardOn(boxPath2(-w / 2, -h * 0.27, w, h * 0.77, u * 0.01), '#26242a', u);
        g.strokeStyle = '#f7f2e4aa';
        g.lineWidth = u * 0.003;
        g.strokeRect(-w * 0.45, h * 0.37, w * 0.9, h * 0.09);
        for (const x of [-0.15, 0.15]) g.strokeRect(w * x, h * 0.37, 0.01, h * 0.09);
        grainIn(P);
        for (const [y, r] of [[-h * 0.315, 0], [-h * 0.43, -0.09]]) {
          g.save();
          g.translate(-w / 2, y);
          g.rotate(r);
          const Q = boxPath2(0, -h * 0.045, w, h * 0.09);
          cardOn(Q, '#26242a', u * 0.6);
          g.clip(Q);
          g.fillStyle = '#f7f2e4';
          for (let i = 0; i < 8; i++) {
            g.beginPath();
            const x = (i * w) / 7;
            g.moveTo(x, h * 0.05);
            g.lineTo(x + w * 0.07, h * 0.05);
            g.lineTo(x + w * 0.07 + h * 0.07, -h * 0.05);
            g.lineTo(x + h * 0.07, -h * 0.05);
            g.fill();
          }
          g.restore();
        }
      }
    },
    poster: {
      n: '海报',
      re: /[酷王]|自由|疯狂|年轻|青春|反抗|最好|第一|\b(king|queen|free|freedom|wild|crazy|young|rebel|best|hero|boss|wanted)\b/i,
      size: [[0.46, 0.82], [0.8, 0.44]],
      box: [0.84, 0.56, 0, 0.02],
      ink: K => (isLight(K.band) ? K.ink : ['#fff6e4', '#ffe08a']),
      draw(w, h, u, sd) {
        const K = skinNow(),
          P = tornOf(w / 2, h / 2, sd, u * 0.008);
        cardOn(P, K.band, u);
        g.save();
        g.clip(P);
        g.fillStyle = '#ffffff1c';
        for (let i = 0; i < 18; i++) {
          g.beginPath();
          g.moveTo(0, h * 0.1);
          g.arc(0, h * 0.1, w + h, (i / 9) * Math.PI, ((i + 0.5) / 9) * Math.PI);
          g.fill();
        }
        g.strokeStyle = '#fff6e4';
        g.lineWidth = u * 0.005;
        g.strokeRect(-w * 0.45, -h * 0.46, w * 0.9, h * 0.92);
        g.restore();
        g.fillStyle = '#ffe08a';
        for (const x of [-0.3, 0, 0.3]) {
          g.save();
          g.translate(w * x, -h * 0.37);
          g.fill(spikes(h * 0.042, 0.45, 5, 0));
          g.restore();
        }
        g.fillStyle = '#fff6e4';
        g.fillRect(-w * 0.3, h * 0.37, w * 0.6, h * 0.014);
        g.fillRect(-w * 0.2, h * 0.4, w * 0.4, h * 0.01);
        grainIn(P);
      }
    },
    billboard: {
      n: '广告牌',
      re: /大声|全世界|看着我|宣布|骄傲|相信|向前|高处|\b(loud|watch|proud|believe|big|bigger|higher|future)\b/i,
      size: [[0.64, 0.5], [0.94, 0.28]],
      box: [0.86, 0.68, 0, 0],
      ink: K => K.ink,
      draw(w, h, u) {
        g.strokeStyle = '#5b6064';
        g.lineWidth = u * 0.016;
        for (const x of [-0.3, 0.3]) {
          g.beginPath();
          g.moveTo(w * x, h * 0.4);
          g.lineTo(w * x, h * 0.95);
          g.stroke();
        }
        const P = cardOn(boxPath(w, h), skinNow().paper, u);
        g.strokeStyle = skinNow().band;
        g.lineWidth = h * 0.05;
        g.strokeRect(-w / 2 + h * 0.045, -h / 2 + h * 0.045, w - h * 0.09, h - h * 0.09);
        grainIn(P);
        for (const x of [-0.32, 0, 0.32]) {
          const G = g.createRadialGradient(w * x, -h / 2, 0, w * x, -h / 2, h * 0.5);
          G.addColorStop(0, 'rgba(255,240,180,.75)');
          G.addColorStop(1, 'rgba(255,240,180,0)');
          g.fillStyle = G;
          g.beginPath();
          g.arc(w * x, -h / 2, h * 0.5, 0, Math.PI);
          g.fill();
          g.fillStyle = '#3a3d40';
          g.fillRect(w * x - h * 0.05, -h * 0.56, h * 0.1, h * 0.06);
        }
      }
    },
    homework: {
      n: '作业本',
      re: /写|日记|秘密|心事|诗|句子|草稿|\b(write|writing|wrote|written|secret|secrets|diary|line|lines|page|book)\b/i,
      size: [[0.48, 0.76], [0.84, 0.4]],
      box: [0.74, 0.7, 0.05, 0],
      ink: K => K.ink,
      draw(w, h, u, sd) {
        const P = tornOf(w / 2, h / 2, sd, u * 0.005);
        cardOn(P, dye('#fbf9ee', 'paper'), u);
        g.save();
        g.clip(P);
        g.fillStyle = dye('#7fa6cf') + '77';
        for (let y = -h * 0.38; y < h / 2; y += h * 0.068) g.fillRect(-w / 2, y, w, Math.max(1, u * 0.0018));
        g.fillStyle = dye('#d0554f') + 'aa';
        g.fillRect(-w * 0.37, -h / 2, Math.max(1.5, u * 0.0026), h);
        g.restore();
        dots_([-0.34, 0, 0.34].map(y => [-w * 0.43, h * y]), h * 0.018, 'rgba(40,26,16,.55)');
        grainIn(P);
      }
    },
    bandaid: {
      n: '创可贴',
      re: /[痛疼伤疤碎]|医|治愈|病|流血|\b(hurt|hurts|pain|heal|healing|bleed|bleeding|broken|scar|scars|wound|sick|ache)\b/i,
      size: [[0.76, 0.34], [0.94, 0.19]],
      box: [0.56, 0.8, 0, 0],
      ink: () => ['#4a2f22', dye('#b3302c')],
      draw(w, h, u, sd) {
        const P = cardOn(boxPath(w, h, h * 0.5), isDuo() ? skinNow().cut[1][1] : '#e3b48c', u);
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = -2; j <= 2; j++) dots_([[s * (w * 0.335 + i * h * 0.13), j * h * 0.14]], h * 0.02, 'rgba(90,50,25,.35)');
        g.fillStyle = '#f7ead2';
        g.fill(boxPath(w * 0.6, h * 0.9, h * 0.07));
        g.strokeStyle = 'rgba(90,50,25,.25)';
        g.lineWidth = Math.max(1, h * 0.008);
        g.stroke(boxPath(w * 0.6, h * 0.9, h * 0.07));
        grainIn(P);
      }
    },
    receipt: {
      n: '小票',
      re: /钱|花光|花掉|代价|浪费|还债|欠|付出|\b(money|pay|paid|cost|price|buy|bought|owe|cheap|rich|cash|spend)\b/i,
      size: [[0.36, 0.84], [0.66, 0.44]],
      box: [0.86, 0.52, 0, -0.06],
      ink: K => K.ink,
      draw(w, h, u, sd) {
        const P = new Path2D(),
          n = 16,
          j = w / n;
        for (let i = 0; i <= n; i++) P.lineTo(-w / 2 + i * j, -h / 2 + (i % 2 ? j * 0.5 : 0));
        for (let i = n; i >= 0; i--) P.lineTo(-w / 2 + i * j, h / 2 - (i % 2 ? j * 0.5 : 0));
        P.closePath();
        cardOn(P, '#fbf9f1', u);
        g.fillStyle = '#2b2622';
        g.fillRect(-w * 0.22, -h * 0.43, w * 0.44, h * 0.03);
        g.globalAlpha *= 0.6;
        for (let i = 0; i < 24; i++) g.fillRect(-w * 0.4 + i * w * 0.034, -h * 0.355, w * 0.02, h * 0.004);
        for (let i = 0; i < 34; i++) g.fillRect(-w * 0.34 + i * w * 0.02, h * 0.32, w * (0.004 + 0.011 * rnd(sd + i)), h * 0.1);
        for (let i = 0; i < 24; i++) g.fillRect(-w * 0.4 + i * w * 0.034, h * 0.26, w * 0.02, h * 0.004);
        g.globalAlpha /= 0.6;
        grainIn(P);
      }
    },
    chat: {
      n: '手机消息',
      re: /消息|短信|手机|回复|已读|在吗|晚安|未接|\b(text|message|messages|phone|reply|online|goodnight|dial)\b/i,
      size: [[0.36, 0.88], [0.62, 0.48]],
      box: [0.78, 0.46, 0, -0.02],
      ink: K => K.ink,
      draw(w, h, u) {
        const K = skinNow(),
          P = cardOn(boxPath(w, h, w * 0.11), '#1e1f26', u),
          m = w * 0.045;
        g.fillStyle = isDuo() ? K.paper : '#dfe7ec';
        g.fill(boxPath(w - m * 2, h - m * 2, w * 0.08));
        g.fillStyle = '#1e1f26';
        g.fill(boxPath2(-w * 0.14, -h / 2 + m * 0.6, w * 0.28, h * 0.032, h * 0.016));
        g.fillStyle = '#ffffff';
        g.fill(boxPath2(-w * 0.42, -h * 0.3, w * 0.84, h * 0.56, w * 0.07));
        g.fillStyle = K.band;
        g.fill(boxPath2(w * 0.02, h * 0.31, w * 0.38, h * 0.065, h * 0.03));
        g.fillStyle = '#9fb0ba';
        g.fillRect(-w * 0.14, -h * 0.385, w * 0.28, h * 0.018);
        grainIn(P);
      }
    },
    postmark: {
      n: '邮戳',
      re: /地点|到达|等你|远处|告诉你|\b(from|arrive|arrived|somewhere|wait|waiting|far)\b/i,
      size: [[0.5, 0.86], [0.84, 0.47]],
      box: [0.62, 0.42, 0, 0],
      ink: K => [K.ink[1], K.ink[1]],
      draw(w, h, u) {
        const r = Math.min(w, h) * 0.47,
          K = skinNow(),
          P = cardOn(round(r * 1.06, 3), K.paper, u);
        g.strokeStyle = K.ink[1];
        for (const [k, q] of [[0.94, 0.03], [0.74, 0.012]]) {
          g.lineWidth = r * q;
          g.beginPath();
          g.arc(0, 0, r * k, 0, 7);
          g.stroke();
        }
        g.fillStyle = K.ink[1];
        for (let i = 0; i < 24; i++) {
          g.save();
          g.rotate((i / 24) * Math.PI * 2);
          g.fillRect(-r * 0.012, -r * 0.9, r * (i % 3 ? 0.022 : 0.05), r * 0.11);
          g.restore();
        }
        grainIn(P);
      }
    }
  };
function boxPath2(x, y, w, h, r = 0) {
  const P = new Path2D();
  P.roundRect(x, y, w, h, r);
  return P;
}
/* 现在才有的东西，古风的歌里不用 */
const MODERN = ['licence', 'neon', 'cassette', 'lightbox', 'slate', 'bandaid', 'receipt', 'chat', 'billboard', 'polaroid', 'strip'];
/* 什么都没唱到时用的，写什么都说得过去 */
const PLAIN = ['memo', 'tag', 'strip', 'bubble', 'polaroid', 'homework', 'poster', 'billboard'];
/* 这一句写在哪样东西上合适：{ k 哪一样, hit 是不是唱到了 }。avoid 是刚用过的 */
function signFor(s, avoid = []) {
  const x = S.lines[s.L.i],
    t = x.text + ' ' + (x.tr || ''),
    n = unitsOf(x.text),
    ok = k => !avoid.includes(k) && !(S.style === 'east' && MODERN.includes(k)) && (SIGNS[k].per ? n >= 4 && n <= 30 : n >= 4 && n <= 44) && (k !== 'bandaid' || n <= 18),
    A = Object.keys(SIGNS).filter(k => SIGNS[k].re.test(t) && ok(k)),
    B = A.length ? A : PLAIN.filter(ok),
    k = B[Math.floor(rnd(s.seed + 41) * B.length)];
  return k ? { k, hit: A.length > 0 } : null;
}
/* 一整句写在一张上的版面。p 见 world.js 的 FORMS */
function signPlan(k, p) {
  const Z = SIGNS[k],
    note_ = FORMS.note.at(p);
  if (Z.per) {
    const q = FORMS[p.wide ? 'side' : 'top'].at(p);
    return { ...q, B: [{ ...q.B[0], x: p.wide ? -p.s * 0.235 : 0, w: p.wide ? 0.42 : 0.78, how: 'plate', sign: k }] };
  }
  const [w, h] = Z.size[p.wide ? 0 : 1],
    [bw, bh, dx, dy] = Z.box,
    b = note_.B[0],
    x = p.wide ? -p.s * (0.475 - w / 2) : 0;
  return { ...note_, B: [{ x, y: p.wide ? 0.49 : 0.05 + h / 2 + 0.03, w: w * bw, h: h * bh, how: 'ink', sheet: { w, h, r: b.sheet.r, kind: k, dx: w * dx, dy: h * dy } }] };
}

/* 一路牵过去的那根线：从头一句牵到末一句，唱到哪儿牵到哪儿，主角也挂在上面。
   画在 P 这几点连成的线上（已经取得很密），u 是画面短边；挂在线上的小东西隔一段一个 */
const along = (P, gap, fn) => {
  let left = gap * 0.5,
    n = 0;
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let x = left;
    for (; x < d; x += gap) fn(a[0] + ((b[0] - a[0]) * x) / d, a[1] + ((b[1] - a[1]) * x) / d, Math.atan2(b[1] - a[1], b[0] - a[0]), n++);
    left = x - d;
  }
};
const lineOn_ = (P, c, w, dash = []) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.setLineDash(dash);
  g.beginPath();
  P.forEach(p => g.lineTo(p[0], p[1]));
  g.stroke();
  g.setLineDash([]);
};
const CORDS = {
  rope(P, u) {
    lineOn_(P, '#3a2612', u * 0.011);
    lineOn_(P, dye('#c79a5e', 'paper'), u * 0.0075);
    lineOn_(P, '#7d5a30', u * 0.0075, [u * 0.004, u * 0.011]);
  },
  thread(P, u) {
    lineOn_(P, skinNow().rim, u * 0.0075);
    lineOn_(P, dye('#b8232a'), u * 0.0042);
  },
  ribbon(P, u) {
    const c = skinNow().band;
    lineOn_(P, skinNow().rim, u * 0.022);
    lineOn_(P, c, u * 0.016);
    lineOn_(P, '#ffffff55', u * 0.002);
  },
  chain(P, u) {
    lineOn_(P, 'rgba(20,12,8,.45)', u * 0.014);
    along(P, u * 0.019, (x, y, a, n) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.strokeStyle = dye('#c9a257', 'paper');
      g.lineWidth = u * 0.0036;
      g.beginPath();
      if (n % 2) g.ellipse(0, 0, u * 0.0125, u * 0.0065, 0, 0, 7);
      else (g.moveTo(-u * 0.011, 0), g.lineTo(u * 0.011, 0));
      g.stroke();
      g.restore();
    });
  },
  vine(P, u, t) {
    lineOn_(P, '#26361f', u * 0.008);
    lineOn_(P, dye('#56733d', 'band'), u * 0.005);
    along(P, u * 0.036, (x, y, a, n) => {
      const s = u * (0.016 + 0.01 * rnd(n * 3)),
        d = n % 2 ? 1 : -1;
      g.save();
      g.translate(x, y);
      g.rotate(a + d * (0.9 + 0.3 * rnd(n)) + Math.sin(t * 1.2 + n) * 0.06);
      g.fillStyle = skinNow().rim;
      g.beginPath();
      g.ellipse(s * 0.9, 0, s * 1.05, s * 0.5, 0, 0, 7);
      g.fill();
      g.fillStyle = dye(['#5f8244', '#7a9a55', '#48683a'][n % 3], n % 2 ? 'band' : 'paper');
      g.beginPath();
      g.ellipse(s * 0.9, 0, s * 0.88, s * 0.36, 0, 0, 7);
      g.fill();
      g.restore();
    });
  },
  lights(P, u, t) {
    lineOn_(P, '#241c1a', u * 0.0045);
    along(P, u * 0.075, (x, y, a, n) => {
      const c = isDuo() ? skinNow().cut[1][1] : ['#ffd86b', '#ff8d6b', '#8fd3ff', '#ffb0d0'][n % 4],
        on = 0.55 + 0.45 * Math.sin(t * 2.2 + n * 2.1);
      g.globalAlpha *= on;
      g.save();
      g.translate(x, y + u * 0.016);
      sprite('glow' + c, u * 0.07, u * 0.07, () => {
        const G = g.createRadialGradient(0, 0, 0, 0, 0, u * 0.035);
        G.addColorStop(0, c + 'aa');
        G.addColorStop(1, c + '00');
        g.fillStyle = G;
        disc(0, 0, u * 0.035);
      });
      g.restore();
      g.globalAlpha /= on;
      g.fillStyle = '#241c1a';
      g.fillRect(x - u * 0.003, y, u * 0.006, u * 0.008);
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x, y + u * 0.016, u * 0.007, u * 0.0095, 0, 0, 7);
      g.fill();
    });
  },
  flags(P, u, t) {
    lineOn_(P, '#3a2a20', u * 0.004);
    const K = skinNow(),
      C = [K.band, K.cut[0][1], K.cut[1][1], K.paper];
    along(P, u * 0.062, (x, y, a, n) => {
      g.save();
      g.translate(x, y);
      g.rotate(a + Math.sin(t * 1.6 + n * 0.7) * 0.08);
      const s = u * 0.024,
        tri = k => {
          g.beginPath();
          g.moveTo(-s * k, 0);
          g.lineTo(s * k, 0);
          g.lineTo(0, s * 1.7 * k);
          g.fill();
        };
      g.fillStyle = K.rim;
      tri(1.16);
      g.fillStyle = C[n % C.length];
      tri(0.92);
      g.restore();
    });
  },
  clips(P, u, t) {
    lineOn_(P, '#4a3626', u * 0.004);
    const K = skinNow();
    along(P, u * 0.16, (x, y, a, n) => {
      g.save();
      g.translate(x, y);
      g.rotate(Math.sin(t * 1.3 + n) * 0.07);
      const w = u * 0.05,
        h = u * 0.06;
      g.fillStyle = K.rim;
      g.fillRect(-w / 2, 0, w, h);
      g.fillStyle = [K.band, K.cut[0][1], K.ink[0]][n % 3];
      g.globalAlpha *= 0.75;
      g.fillRect(-w * 0.4, h * 0.09, w * 0.8, h * 0.62);
      g.globalAlpha /= 0.75;
      g.fillStyle = '#c99a5b';
      g.fillRect(-u * 0.004, -u * 0.008, u * 0.008, u * 0.02);
      g.restore();
    });
  }
};
/* 线在第 s 站正中有多高，两站中间垂下去多少，按画面高算 */
const CORD_Y = () => (wideNow() ? 0.045 : 0.03),
  CORD_SAG = () => (wideNow() ? 0.085 : 0.05),
  cordAt = d => CORD_Y() + CORD_SAG() * Math.sin(Math.PI * Math.min(1, Math.abs(d)));
function drawCord(C, t) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    draw = CORDS[styleNow().cord];
  if (!draw || pen.bare || pen.mode === 'none') return;
  const A = world.st.filter(s => s.kind !== 'end' && !s.first);
  for (let i = 1; i < A.length; i++) {
    const [p, s] = [A[i - 1], A[i]],
      dx = s.x - p.x,
      dy = s.y - p.y;
    if (Math.hypot(dx, dy) > 1.45 || Math.min(Math.abs(p.x - C.x), Math.abs(s.x - C.x)) > 1.2 / C.z || Math.min(Math.abs(p.y - C.y), Math.abs(s.y - C.y)) > 1.2 / C.z) continue;
    /* 前头总露出半截，镜头动身了再往前牵 */
    const k = pen.flat || i < C.i ? 1 : 0.56 + 0.44 * clamp((t - s.t + s.lead) / (s.lead + s.tail + 0.01));
    if (!pen.flat && t < p.t - (p.lead || 0) && p.kind !== 'title') continue;
    const n = 26,
      P = Array.from({ length: Math.max(2, Math.ceil(n * k) + 1) }, (_, j) => {
        const f = Math.min(j / n, k);
        /* 大画换行时往外兜一圈，不从两格正中穿过去 */
        const out_ = Math.abs(dy) > 0.5 && world.kind === 'mural' ? 0.47 * Math.sin(Math.PI * f) * (Math.round(p.y / STEP) % 2 ? -1 : 1) : 0;
        return [W / 2 + (p.x + dx * f + out_ - C.x) * W, (p.y + dy * f - C.y + CORD_Y() + CORD_SAG() * Math.sin(Math.PI * f)) * H];
      });
    g.save();
    g.lineCap = g.lineJoin = 'round';
    draw(P, u, t);
    g.restore();
  }
}
