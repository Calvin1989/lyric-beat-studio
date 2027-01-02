/* 导出：逐帧编码 MP4；浏览器不支持时改为实时录制 */
/* 清晰度。k 是画面缩到几成，v 是每秒给多少数据，标准是 1 */
const QUALITY = {
  '': { n: '1080p，标准', k: 1, v: 1 },
  fine: { n: '1080p，更清晰，文件大', k: 1, v: 2.5 },
  small: { n: '720p，文件小，方便发微信', k: 2 / 3, v: 0.5 }
};
/* 画面一秒给多少数据 */
const bitsOf = (FPS, q) => (FPS > 30 ? 12e6 : 8e6) * q.v;
let quit = false;
const setQuit = v => (quit = v);
const fileName = (x, d = S) => ((d.name || d.ttl || '歌词视频').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || '歌词视频') + x;
async function vcfg(w, h, FPS, q = QUALITY['']) {
  if (!window.VideoEncoder || !window.AudioEncoder || !window.Mp4Muxer) return null;
  let v = null,
    a = null;
  for (const c of ['avc1.64002a', 'avc1.640028', 'avc1.4d002a', 'avc1.42e02a']) {
    const o = { codec: c, width: w, height: h, bitrate: bitsOf(FPS, q), framerate: FPS };
    try {
      if ((await VideoEncoder.isConfigSupported(o)).supported) {
        v = o;
        break;
      }
    } catch (e) {}
  }
  for (const [c, m] of [
    ['mp4a.40.2', 'aac'],
    ['opus', 'opus']
  ]) {
    const q = { codec: c, sampleRate: 48000, numberOfChannels: 2, bitrate: 192e3 };
    try {
      if ((await AudioEncoder.isConfigSupported(q)).supported) {
        a = { q, m };
        break;
      }
    } catch (e) {}
  }
  return v && a ? { v, a } : null;
}
/* 边编码边把视频交给浏览器存成一块块文件，不全堆在内存里。长视频和 60 帧才不会把网页撑垮 */
function fileSink() {
  const done_ = [],
    fix = [];
  let part = [],
    n = 0,
    end = 0;
  const flush = () => {
    if (n) done_.push(new Blob(part));
    part = [];
    n = 0;
  };
  return {
    target: new Mp4Muxer.StreamTarget({
      onData(d, at) {
        /* 开头的目录要等全部编完才知道，最后回来补 */
        if (at < end) {
          fix.push([at, d.slice()]);
          return;
        }
        if (at > end) part.push(new Uint8Array(at - end));
        part.push(d.slice());
        n += at - end + d.length;
        end = at + d.length;
        if (n > 8e6) flush();
      }
    }),
    done() {
      flush();
      let f = new Blob(done_);
      for (const [at, d] of fix) f = new Blob([f.slice(0, at), d, f.slice(at + d.length)]);
      return f.slice(0, f.size, 'video/mp4');
    }
  };
}
/* 交给编码器的画布。要缩小的另开一块，每画好一帧就缩一次；不缩就是预览那一块 */
function outCanvas(q) {
  if (q.k === 1) return { c: cv, draw() {} };
  const c = document.createElement('canvas'),
    x = c.getContext('2d', { alpha: false });
  c.width = Math.round(cv.width * q.k);
  c.height = Math.round(cv.height * q.k);
  x.imageSmoothingQuality = 'high';
  return { c, draw: () => x.drawImage(cv, 0, 0, c.width, c.height) };
}
/* 是不是只导出一段，是的话开头结尾要淡入淡出 */
const isPart = (a, z) => a > 0 || z < dur - 0.01 || !!S.seg;
async function offline(c, O, FPS, on, a, z) {
  const len = z - a,
    part = isPart(a, z),
    N = Math.ceil(len * FPS),
    sink = fileSink(),
    mux = new Mp4Muxer.Muxer({
      target: sink.target,
      /* 声音每块 960 或 1024 个采样，按多的算，再留一点余量 */
      fastStart: { expectedVideoChunks: N, expectedAudioChunks: Math.ceil((len * 48000) / 960) + 20 },
      video: { codec: 'avc', width: O.c.width, height: O.c.height, frameRate: FPS },
      audio: { codec: c.a.m, numberOfChannels: 2, sampleRate: 48000 }
    });
  let err = null;
  const V = new VideoEncoder({ output: (k, m) => mux.addVideoChunk(k, m), error: e => (err = e) }),
    A = new AudioEncoder({ output: (k, m) => mux.addAudioChunk(k, m), error: e => (err = e) });
  V.configure(c.v);
  A.configure(c.a.q);
  try {
    const o = new OfflineAudioContext(2, Math.ceil(len * 48000), 48000),
      s = o.createBufferSource();
    s.buffer = buf;
    s.connect(fadeTo(o, o.destination, 0, len, part));
    s.start(0, a);
    const r = await o.startRendering(),
      l_ = r.getChannelData(0),
      r_ = r.getChannelData(1),
      Q = 4800;
    for (let i = 0; i < r.length; i += Q) {
      const n = Math.min(Q, r.length - i),
        d = new Float32Array(n * 2);
      d.set(l_.subarray(i, i + n));
      d.set(r_.subarray(i, i + n), n);
      const ad = new AudioData({
        format: 'f32-planar',
        sampleRate: 48000,
        numberOfFrames: n,
        numberOfChannels: 2,
        timestamp: Math.round((i / 48000) * 1e6),
        data: d
      });
      A.encode(ad);
      ad.close();
    }
    await A.flush();
    const mc = new MessageChannel(),
      tick = () =>
        new Promise(r => {
          mc.port1.onmessage = r;
          mc.port2.postMessage(0);
        }),
      b0 = performance.now();
    for (let i = 0; i < N; i++) {
      if (quit) throw { quit: 1 };
      if (err) throw err;
      await mediaAt(a + i / FPS, true);
      frame(a + i / FPS);
      if (part) dimEnd(len - i / FPS);
      O.draw();
      const f = new VideoFrame(O.c, { timestamp: Math.round((i / FPS) * 1e6), duration: Math.round(1e6 / FPS) });
      V.encode(f, { keyFrame: i % (FPS * 2) === 0 });
      f.close();
      while (V.encodeQueueSize > 6 && !err) await tick();
      if (i % 6 === 0) {
        on(i / N, i > 60 ? ((performance.now() - b0) / 1000 / (i + 1)) * (N - i) : null);
        await tick();
      }
    }
    await V.flush();
    mux.finalize();
    return sink.done();
  } finally {
    closeReels();
    for (const x of [V, A]) if (x.state !== 'closed') x.close();
  }
}
async function live(O, FPS, on, a, z, q) {
  const len = z - a,
    part = isPart(a, z);
  const ty = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(
    x => window.MediaRecorder && MediaRecorder.isTypeSupported(x)
  );
  if (!ty) throw Error('no recorder');
  const c = AC();
  await c.resume();
  const d = c.createMediaStreamDestination(),
    st = new MediaStream([...O.c.captureStream(FPS).getVideoTracks(), ...d.stream.getAudioTracks()]),
    R = new MediaRecorder(st, { mimeType: ty, videoBitsPerSecond: 8e6 * q.v }),
    P = [];
  R.ondataavailable = e => P.push(e.data);
  const s = c.createBufferSource();
  s.buffer = buf;
  const z0 = c.currentTime + 0.1;
  s.connect(fadeTo(c, d, z0, len, part));
  frame(a);
  O.draw();
  R.start(1000);
  s.start(z0, a);
  await new Promise(r => {
    const f = () => {
      const t = c.currentTime - z0;
      if (quit || t >= len) return r();
      const p = a + clamp(t, 0, len);
      syncMedia(p);
      frame(p);
      if (part) dimEnd(len - t);
      O.draw();
      on(t / len, len - t);
      requestAnimationFrame(f);
    };
    f();
  });
  try {
    s.stop();
  } catch (e) {}
  await new Promise(r => {
    R.onstop = r;
    R.stop();
  });
  if (quit) throw { quit: 1 };
  return new Blob(P, { type: ty });
}

/* 只导出一段时，声音开头淡入、结尾淡出，画面最后也渐暗。*/
const FADE_IN = 0.12,
  FADE_OUT = 0.9;
function fadeTo(c, to, t0, len, on) {
  const v = c.createGain();
  v.connect(to);
  if (on) {
    const a = Math.min(FADE_IN, len / 2),
      z = Math.min(FADE_OUT, len / 2);
    v.gain.setValueAtTime(0, t0);
    v.gain.linearRampToValueAtTime(1, t0 + a);
    v.gain.setValueAtTime(1, t0 + len - z);
    v.gain.linearRampToValueAtTime(0, t0 + len);
  }
  return v;
}
function dimEnd(left) {
  const n = FADE_OUT / 1.5;
  if (left < n) {
    g.save();
    g.globalAlpha = 1 - Math.max(0, left) / n;
    g.fillStyle = '#000000';
    g.fillRect(0, 0, cv.width, cv.height);
    g.restore();
  }
}
