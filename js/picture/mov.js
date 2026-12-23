/* 透明视频：每一帧存成带透明的 PNG，按顺序装进 MOV。剪辑软件都按这种方式读透明画面。
   MOV 的结构很简单：先是一大块画面数据，最后是目录，写明每一帧多大、放在哪 */
function movFile(w, h, fps, parts, sizes) {
  const te = new TextEncoder(),
    u32 = (...v) => {
      const d = new DataView(new ArrayBuffer(v.length * 4));
      v.forEach((x, i) => d.setUint32(i * 4, x));
      return new Uint8Array(d.buffer);
    },
    u16 = (...v) => {
      const d = new DataView(new ArrayBuffer(v.length * 2));
      v.forEach((x, i) => d.setUint16(i * 2, x));
      return new Uint8Array(d.buffer);
    },
    box = (id, ...B) => {
      const n = B.reduce((a, x) => a + x.length, 8),
        o = new Uint8Array(n);
      o.set(u32(n));
      o.set(te.encode(id), 4);
      let p = 8;
      for (const x of B) {
        o.set(x, p);
        p += x.length;
      }
      return o;
    },
    N = sizes.length,
    unit = 600 / fps,
    len = N * unit,
    same = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000),
    ftyp = box('ftyp', te.encode('qt  '), u32(0x200), te.encode('qt  ')),
    total = sizes.reduce((a, b) => a + b, 0),
    /* 数据可能超过 4 GB，长度和位置都用 64 位 */
    head = new Uint8Array([...u32(1), ...te.encode('mdat'), ...u32(Math.floor((total + 16) / 2 ** 32), (total + 16) >>> 0)]),
    off = new Uint32Array(N * 2);
  let at = ftyp.length + head.length;
  sizes.forEach((s, i) => {
    off[i * 2] = Math.floor(at / 2 ** 32);
    off[i * 2 + 1] = at >>> 0;
    at += s;
  });
  const name = new Uint8Array(32);
  name[0] = 3;
  name.set(te.encode('PNG'), 1);
  const png = box(
      'png ',
      u16(0, 0, 0, 1),
      u16(0, 0),
      u32(0, 0, 512),
      u16(w, h),
      u32(0x480000, 0x480000, 0),
      u16(1),
      name,
      /* 32 位：红绿蓝加透明 */
      u16(32, 0xffff)
    ),
    stbl = box(
      'stbl',
      box('stsd', u32(0, 1), png),
      box('stts', u32(0, 1, N, unit)),
      box('stsc', u32(0, 1, 1, 1, 1)),
      box('stsz', u32(0, 0, N, ...sizes)),
      box('co64', u32(0, N, ...off))
    ),
    minf = box(
      'minf',
      box('vmhd', u32(1), u16(0x40, 0x8000, 0x8000, 0x8000)),
      box('hdlr', u32(0), te.encode('dhlralis'), u32(0, 0, 0), new Uint8Array(1)),
      box('dinf', box('dref', u32(0, 1), box('alis', u32(1)))),
      stbl
    ),
    trak = box(
      'trak',
      box('tkhd', u32(15, 0, 0, 1, 0, len, 0, 0), u16(0, 0, 0, 0), same, u32(w * 65536, h * 65536)),
      box(
        'mdia',
        box('mdhd', u32(0, 0, 0, 600, len), u16(0, 0)),
        box('hdlr', u32(0), te.encode('mhlrvide'), u32(0, 0, 0), new Uint8Array(1)),
        minf
      )
    ),
    moov = box(
      'moov',
      box('mvhd', u32(0, 0, 0, 600, len, 0x10000), u16(0x100, 0), u32(0, 0), same, u32(0, 0, 0, 0, 0, 0, 2)),
      trak
    );
  return new Blob([ftyp, head, ...parts, moov], { type: 'video/quicktime' });
}
/* 从 a 秒到 z 秒，只画字 */
async function clearVideo(FPS, on, a, z) {
  const N = Math.ceil((z - a) * FPS),
    c = document.createElement('canvas'),
    parts = [],
    sizes = [],
    wait = [],
    b0 = performance.now();
  c.width = cv.width;
  c.height = cv.height;
  c.ctx = hookTint(c.getContext('2d'));
  const take = async () => {
    const b = await wait.shift();
    if (!b) throw Error('png');
    sizes.push(b.size);
    parts.push(b);
  };
  for (let i = 0; i < N; i++) {
    if (quit) throw { quit: 1 };
    onCanvas(c, () => {
      pen.clear = true;
      frame(a + i / FPS);
    });
    /* 压缩在后台做，同时排几张，不用干等 */
    wait.push(new Promise(ok => c.toBlob(ok, 'image/png')));
    if (wait.length > 3) await take();
    if (i % 3 === 0) {
      on(i / N, i > 30 ? ((performance.now() - b0) / 1000 / (i + 1)) * (N - i) : null);
      await new Promise(r => setTimeout(r, 0));
    }
  }
  while (wait.length) await take();
  return movFile(c.width, c.height, FPS, parts, sizes);
}
