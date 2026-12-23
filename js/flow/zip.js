/* 打包和拆开 zip，不压缩，歌和照片本来就压过了 */
const CRC = (() => {
  const T = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    T[n] = c;
  }
  return u => {
    let c = -1;
    for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  };
})();
async function zipUp(files) {
  const te = new TextEncoder(),
    parts = [],
    dir = [];
  let at = 0;
  for (const { path, blob } of files) {
    const n = te.encode(path),
      u = new Uint8Array(await blob.arrayBuffer()),
      c = CRC(u),
      h = new DataView(new ArrayBuffer(30)),
      d = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x800, true);
    h.setUint16(12, 33, true);
    h.setUint32(14, c, true);
    h.setUint32(18, u.length, true);
    h.setUint32(22, u.length, true);
    h.setUint16(26, n.length, true);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x800, true);
    d.setUint16(14, 33, true);
    d.setUint32(16, c, true);
    d.setUint32(20, u.length, true);
    d.setUint32(24, u.length, true);
    d.setUint16(28, n.length, true);
    d.setUint32(42, at, true);
    parts.push(h.buffer, n, blob);
    dir.push(d.buffer, n);
    at += 30 + n.length + u.length;
  }
  const size = dir.reduce((a, x) => a + x.byteLength, 0),
    e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, size, true);
  e.setUint32(16, at, true);
  return new Blob([...parts, ...dir, e.buffer], { type: 'application/zip' });
}
async function unzip(file) {
  const buf_ = await file.arrayBuffer(),
    v = new DataView(buf_),
    td = new TextDecoder(),
    out_ = {};
  let e = buf_.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('zip');
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i--;) {
    if (v.getUint32(p, true) !== 0x02014b50) throw Error('zip');
    const how = v.getUint16(p + 10, true),
      z = v.getUint32(p + 20, true),
      nl = v.getUint16(p + 28, true),
      name = td.decode(new Uint8Array(buf_, p + 46, nl)),
      h = v.getUint32(p + 42, true),
      at = h + 30 + v.getUint16(h + 26, true) + v.getUint16(h + 28, true);
    let b = new Blob([new Uint8Array(buf_, at, z)]);
    if (how === 8) b = await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    else if (how) throw Error('zip');
    out_[name.replace(/^.*?(project\.json|song\/|media\/)/, '$1')] = b;
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out_;
}
