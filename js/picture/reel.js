/* 导出时顺着往下解视频，一帧接一帧，不用每帧都让播放器跳一次，快几十倍，也不会跳错帧。
   自己读 MP4 / MOV 的目录，找到每一帧在文件里的位置，交给浏览器的解码器。
   读不懂的文件（WebM、分段 MP4、浏览器解不了的编码）会报错，由 media.js 改用原来的办法 */
async function boxAt(f, at) {
  const v = new DataView(await f.slice(at, at + 16).arrayBuffer());
  if (v.byteLength < 8) return null;
  let n = v.getUint32(0),
    h = 8;
  if (n === 1) {
    n = Number(v.getBigUint64(8));
    h = 16;
  }
  return { k: String.fromCharCode(...new Uint8Array(v.buffer, 4, 4)), n: n || f.size - at, h };
}
/* 把目录拆成一棵树：每个盒子的名字、内容从哪到哪 */
function boxes(v, a, z) {
  const o = [];
  while (a + 8 <= z) {
    let n = v.getUint32(a),
      h = 8;
    const k = String.fromCharCode(v.getUint8(a + 4), v.getUint8(a + 5), v.getUint8(a + 6), v.getUint8(a + 7));
    if (n === 1) {
      n = Number(v.getBigUint64(a + 8));
      h = 16;
    }
    if (!n) n = z - a;
    if (n < h) break;
    o.push({ k, a: a + h, z: Math.min(z, a + n) });
    a += n;
  }
  return o;
}
const hex2 = x => x.toString(16).padStart(2, '0');
/* 编码的名字，解码器要这个才知道怎么解 */
function codecOf(v, e) {
  const sub = boxes(v, e.a + 78, e.z),
    c = k => sub.find(q => q.k === k),
    u = i => v.getUint8(i),
    raw = q => new Uint8Array(v.buffer.slice(v.byteOffset + q.a, v.byteOffset + q.z));
  const avc = c('avcC'),
    hev = c('hvcC'),
    vp = c('vpcC'),
    av = c('av1C');
  if (avc) return { codec: `avc1.${hex2(u(avc.a + 1))}${hex2(u(avc.a + 2))}${hex2(u(avc.a + 3))}`, description: raw(avc) };
  if (hev) {
    const p = u(hev.a + 1);
    let r = 0;
    for (let i = 0, f = v.getUint32(hev.a + 2); i < 32; i++) r |= ((f >>> i) & 1) << (31 - i);
    let s = `${e.k}.${['', 'A', 'B', 'C'][p >> 6]}${p & 31}.${(r >>> 0).toString(16)}.${p & 32 ? 'H' : 'L'}${u(hev.a + 12)}`;
    const c6 = Array.from({ length: 6 }, (_, i) => u(hev.a + 6 + i));
    while (c6.length && !c6[c6.length - 1]) c6.pop();
    return { codec: s + c6.map(x => '.' + x.toString(16)).join(''), description: raw(hev) };
  }
  const d2 = x => String(x).padStart(2, '0');
  if (vp) return { codec: `vp09.${d2(u(vp.a + 4))}.${d2(u(vp.a + 5))}.${d2(u(vp.a + 6) >> 4)}` };
  if (av) {
    const b = u(av.a + 1),
      t = u(av.a + 2);
    return { codec: `av01.${b >> 5}.${d2(b & 31)}${t & 128 ? 'H' : 'M'}.${t & 64 ? (t & 32 ? '12' : '10') : '08'}` };
  }
  throw Error('codec');
}
async function readIndex(f) {
  let at = 0,
    b;
  while ((b = await boxAt(f, at)) && b.k !== 'moov') at += b.n;
  if (!b) throw Error('moov');
  const v = new DataView(await f.slice(at + b.h, at + b.n).arrayBuffer()),
    kid = (q, k) => boxes(v, q.a, q.z).find(x => x.k === k),
    u4 = i => v.getUint32(i),
    top = boxes(v, 0, v.byteLength),
    movie = top.find(x => x.k === 'mvhd'),
    mts = u4(movie.a + (v.getUint8(movie.a) ? 20 : 12)),
    trak = top
      .filter(x => x.k === 'trak')
      .find(t => {
        const h = kid(kid(t, 'mdia'), 'hdlr');
        return u4(h.a + 8) === 0x76696465; /* vide */
      });
  if (!trak) throw Error('video');
  const mdia = kid(trak, 'mdia'),
    mdhd = kid(mdia, 'mdhd'),
    ts = u4(mdhd.a + (v.getUint8(mdhd.a) ? 20 : 12)),
    st = kid(kid(mdia, 'minf'), 'stbl'),
    T = k => kid(st, k),
    entry = boxes(v, T('stsd').a + 8, T('stsd').z)[0],
    cfg = codecOf(v, entry);
  /* 手机竖着拍的视频，画面是横着存的，另外记了要转多少度 */
  const tk = kid(trak, 'tkhd'),
    m = tk.a + (v.getUint8(tk.a) ? 52 : 40),
    turn = ((Math.round(Math.atan2(v.getInt32(m + 4), v.getInt32(m)) / (Math.PI / 2)) % 4) + 4) % 4;
  /* 开头要跳过或者空出多少 */
  let skip = 0;
  const edts = kid(trak, 'edts'),
    elst = edts && kid(edts, 'elst');
  if (elst) {
    const w = v.getUint8(elst.a),
      n = u4(elst.a + 4);
    for (let i = 0, p = elst.a + 8; i < n; i++, p += w ? 20 : 12) {
      const len = w ? Number(v.getBigUint64(p)) : u4(p),
        s = w ? Number(v.getBigInt64(p + 8)) : v.getInt32(p + 4);
      if (s < 0) skip -= (len / mts) * ts;
      else {
        skip += s;
        break;
      }
    }
  }
  const z = T('stsz'),
    N = u4(z.a + 8),
    same = u4(z.a + 4);
  if (!N) throw Error('empty');
  const S_ = Array.from({ length: N }, (_, i) => ({ n: same || u4(z.a + 12 + i * 4), key: false }));
  /* 每一帧的时间 */
  for (let i = 0, k = 0, t = 0, q = T('stts'); i < u4(q.a + 4); i++)
    for (let c = u4(q.a + 8 + i * 8), d = u4(q.a + 12 + i * 8); c-- && k < N; t += d) S_[k++].t = t;
  const ct = T('ctts');
  if (ct)
    for (let i = 0, k = 0; i < u4(ct.a + 4); i++)
      for (let c = u4(ct.a + 8 + i * 8), d = v.getInt32(ct.a + 12 + i * 8); c-- && k < N;) S_[k++].t += d;
  /* 每一帧在文件里的位置 */
  const co = T('stco') || T('co64'),
    big = co.k === 'co64',
    sc = T('stsc'),
    M = u4(sc.a + 4);
  for (let c = 0, k = 0, j = 0; c < u4(co.a + 4) && k < N; c++) {
    while (j + 1 < M && u4(sc.a + 8 + (j + 1) * 12) <= c + 1) j++;
    let p = big ? Number(v.getBigUint64(co.a + 8 + c * 8)) : u4(co.a + 8 + c * 4);
    for (let i = u4(sc.a + 12 + j * 12); i-- && k < N; k++) {
      S_[k].at = p;
      p += S_[k].n;
    }
  }
  const ss = T('stss');
  if (ss) for (let i = 0; i < u4(ss.a + 4); i++) S_[u4(ss.a + 8 + i * 4) - 1].key = true;
  else for (const s of S_) s.key = true;
  let k = 0;
  S_.forEach((s, i) => {
    s.us = Math.round(((s.t - skip) / ts) * 1e6);
    if (s.key) k = i;
    s.k0 = k;
  });
  if (!S_[0].key || S_.some(s => s.at == null || s.t == null)) throw Error('index');
  return { S_, cfg, turn, order: S_.map((_, i) => i).sort((a, b) => S_[a].us - S_[b].us) };
}
/* 打开一个视频。at(t) 给出第 t 秒的画面；往后要最快，往回跳也行，会从最近的完整帧重新解 */
async function openReel(file, w, h) {
  if (!window.VideoDecoder) throw Error('decoder');
  const { S_, cfg, turn, order } = await readIndex(file);
  if (!(await VideoDecoder.isConfigSupported(cfg)).supported) throw Error('codec');
  let bad = null,
    wake = null,
    fed = 0,
    cur = null,
    win = null,
    ended = false;
  const got = new Map(),
    D = new VideoDecoder({
      output(f) {
        got.set(f.timestamp, f);
        wake && wake();
      },
      error(e) {
        bad = e;
        wake && wake();
      }
    });
  D.ondequeue = () => wake && wake();
  const drop = () => {
      for (const f of got.values()) f.close();
      got.clear();
    },
    /* 一次读几兆，不为每一帧单独读一次文件 */
    bytes = async s => {
      if (!win || s.at < win.a || s.at + s.n > win.a + win.b.byteLength)
        win = { a: s.at, b: await file.slice(s.at, s.at + Math.max(s.n, 4e6)).arrayBuffer() };
      return new Uint8Array(win.b, s.at - win.a, s.n);
    },
    restart = i => {
      drop();
      D.reset();
      D.configure(cfg);
      fed = S_[i].k0;
      ended = false;
    };
  const cvs = document.createElement('canvas'),
    x = cvs.getContext('2d');
  cvs.width = w;
  cvs.height = h;
  restart(0);
  return {
    async at(t) {
      const us = t * 1e6 + 500;
      let lo = 0,
        hi_ = order.length - 1;
      while (lo < hi_) {
        const m = (lo + hi_ + 1) >> 1;
        S_[order[m]].us <= us ? (lo = m) : (hi_ = m - 1);
      }
      const i = order[lo],
        want = S_[i].us;
      if (cur === want) return cvs;
      if ((cur != null && want < cur) || (i < fed && !got.has(want) && (ended || cur == null)) || S_[i].k0 > fed) restart(i);
      while (!got.has(want)) {
        if (bad) throw bad;
        /* 已经过去的先还给解码器，不然它没地方放新的 */
        for (const [k, f] of got)
          if (k < want) {
            f.close();
            got.delete(k);
          }
        if (fed < S_.length && D.decodeQueueSize < 6 && got.size < 6) {
          const s = S_[fed++];
          D.decode(new EncodedVideoChunk({ type: s.key ? 'key' : 'delta', timestamp: s.us, data: await bytes(s) }));
        } else if (fed >= S_.length && !ended) {
          ended = true;
          await D.flush();
          if (!got.has(want)) throw Error('lost');
        } else {
          let z;
          await new Promise(r => {
            wake = r;
            z = setTimeout(r, 4000);
          });
          clearTimeout(z);
          wake = null;
          if (ended && !got.has(want)) throw Error('lost');
        }
      }
      const f = got.get(want);
      for (const [k, q] of got)
        if (k < want) {
          q.close();
          got.delete(k);
        }
      x.save();
      if (turn) {
        x.translate(w / 2, h / 2);
        x.rotate((turn * Math.PI) / 2);
        const [a, b] = turn % 2 ? [h, w] : [w, h];
        x.drawImage(f, -a / 2, -b / 2, a, b);
      } else x.drawImage(f, 0, 0, w, h);
      x.restore();
      f.close();
      got.delete(want);
      cur = want;
      return cvs;
    },
    close() {
      drop();
      if (D.state !== 'closed') D.close();
    }
  };
}
