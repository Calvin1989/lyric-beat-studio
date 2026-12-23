/* 汉字笔顺：一笔一笔写字用。数据在 lib/strokes.js，歌词里有中文才载入。
   每个字有若干笔，每笔有轮廓（path）和中线（mid），坐标是 512 格，y 朝上 */
let inkP = null,
  inkAt = null,
  inkRaw = null;
const inkMemo = new Map();
function needInk() {
  return (inkP ??= (async () => {
    try {
      await addScript('lib/strokes.js');
      const u = Uint8Array.from(atob(window.STROKE_DATA), c => c.charCodeAt(0));
      window.STROKE_DATA = null;
      const raw = new Uint8Array(
          await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
        ),
        [n, no] = new Uint32Array(raw.buffer, 0, 3),
        ops = raw.subarray(12, 12 + no),
        co = raw.subarray(12 + no),
        at = new Map(),
        two = [1, 1, 2, 3, 0];
      let o = 0,
        c = 0,
        code = 0;
      const skip = k => {
        for (; k; k--) while (co[c++] > 127);
      };
      for (let i = 0; i < n; i++) {
        const o0 = o,
          ns = ops[o++];
        let v = 0,
          sh = 0,
          b;
        do {
          b = co[c++];
          v |= (b & 127) << sh;
          sh += 7;
        } while (b > 127);
        code += (v >> 1) ^ -(v & 1);
        at.set(String.fromCharCode(code), [o0, c]);
        for (let s = 0; s < ns; s++) {
          while (ops[o] !== 5) skip(two[ops[o++]] * 2);
          o++;
          skip(ops[o++] * 2);
        }
      }
      inkRaw = { ops, co };
      inkAt = at;
      bus.emit('fonts');
      paint();
    } catch (e) {
      console.warn('笔顺没有载入', e);
    }
  })());
}
/* 取一个字。没有这个字返回 null，由调用的地方改用字体 */
function hanOf(ch) {
  if (!inkAt) {
    if (/[\u4e00-\u9fff]/.test(ch)) needInk();
    return null;
  }
  let r = inkMemo.get(ch);
  if (r !== undefined) return r;
  const p = inkAt.get(ch);
  r = null;
  if (p) {
    const { ops, co } = inkRaw;
    let [o, c] = p;
    const num = () => {
        let v = 0,
          sh = 0,
          b;
        do {
          b = co[c++];
          v |= (b & 127) << sh;
          sh += 7;
        } while (b > 127);
        return (v >> 1) ^ -(v & 1);
      },
      n = ops[o++];
    r = { S: [], len: 0, all: new Path2D() };
    for (let s = 0; s < n; s++) {
      const P = new Path2D();
      let x = 0,
        y = 0;
      const q = () => [(x += num()), (y += num())];
      for (let k; (k = ops[o++]) !== 5;) {
        if (k === 0) P.moveTo(...q());
        else if (k === 1) P.lineTo(...q());
        else if (k === 2) P.quadraticCurveTo(...q(), ...q());
        else if (k === 3) P.bezierCurveTo(...q(), ...q(), ...q());
        else P.closePath();
      }
      x = y = 0;
      const mid = Array.from({ length: ops[o++] }, q),
        len = mid.reduce((a, m, i) => (i ? a + Math.hypot(m[0] - mid[i - 1][0], m[1] - mid[i - 1][1]) : 0), 0) + 40;
      r.S.push({ path: P, mid, len });
      r.len += len;
      r.all.addPath(P);
    }
  }
  if (inkMemo.size > 900) inkMemo.clear();
  inkMemo.set(ch, r);
  return r;
}
/* 移到字的坐标里：原点在字的正中，z 是字号 */
function toHan(z) {
  const k = z / 512;
  g.transform(k, 0, 0, -k, -z / 2, z * 0.3789);
}
/* 写到第 p 成（0 到 1）。wide 大于 0 时只画粗线条，给别的字体当遮罩用 */
function writeHan(H, z, col, p, wide = 0) {
  g.save();
  toHan(z);
  g.fillStyle = g.strokeStyle = col;
  g.lineCap = g.lineJoin = 'round';
  let left = p * H.len;
  for (const s of H.S) {
    if (left <= 0) break;
    const done = left >= s.len;
    if (done && !wide) g.fill(s.path);
    else {
      g.save();
      if (!wide) g.clip(s.path);
      g.lineWidth = wide || 118;
      if (!done) {
        g.setLineDash([Math.max(0.01, (left / s.len) * (s.len - 40)), 9999]);
      }
      g.beginPath();
      s.mid.forEach((m, i) => (i ? g.lineTo(...m) : g.moveTo(...m)));
      g.stroke();
      g.restore();
    }
    left -= s.len;
  }
  g.restore();
}
