/* 导出：逐帧编码 MP4；浏览器不支持时改为实时录制 */
let quit = false;
const setQuit = v => (quit = v);
const fileName = x => ((S.ttl || '歌词视频').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || '歌词视频') + x;
async function vcfg(w, h, FPS) {
  if (!window.VideoEncoder || !window.AudioEncoder || !window.Mp4Muxer) return null;
  let v = null,
    a = null;
  for (const c of ['avc1.64002a', 'avc1.640028', 'avc1.4d002a', 'avc1.42e02a']) {
    const q = { codec: c, width: w, height: h, bitrate: FPS > 30 ? 12e6 : 8e6, framerate: FPS };
    try {
      if ((await VideoEncoder.isConfigSupported(q)).supported) {
        v = q;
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
async function offline(c, FPS, on, a, z) {
  const len = z - a,
    part = a > 0 || z < dur - 0.01;
  const N = Math.ceil(len * FPS),
    sink = fileSink(),
    mux = new Mp4Muxer.Muxer({
      target: sink.target,
      /* 声音每块 960 或 1024 个采样，按多的算，再留一点余量 */
      fastStart: { expectedVideoChunks: N, expectedAudioChunks: Math.ceil((len * 48000) / 960) + 20 },
      video: { codec: 'avc', width: cv.width, height: cv.height, frameRate: FPS },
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
      const f = new VideoFrame(cv, { timestamp: Math.round((i / FPS) * 1e6), duration: Math.round(1e6 / FPS) });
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
async function live(FPS, on, a, z) {
  const len = z - a,
    part = a > 0 || z < dur - 0.01;
  const ty = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(
    x => window.MediaRecorder && MediaRecorder.isTypeSupported(x)
  );
  if (!ty) throw Error('no recorder');
  const c = AC();
  await c.resume();
  const d = c.createMediaStreamDestination(),
    st = new MediaStream([...cv.captureStream(FPS).getVideoTracks(), ...d.stream.getAudioTracks()]),
    R = new MediaRecorder(st, { mimeType: ty, videoBitsPerSecond: 8e6 }),
    P = [];
  R.ondataavailable = e => P.push(e.data);
  const s = c.createBufferSource();
  s.buffer = buf;
  const z0 = c.currentTime + 0.1;
  s.connect(fadeTo(c, d, z0, len, part));
  frame(a);
  R.start(1000);
  s.start(z0, a);
  await new Promise(r => {
    const f = () => {
      const t = c.currentTime - z0;
      if (quit || t >= len) return r();
      const q = a + clamp(t, 0, len);
      syncMedia(lineAt(q) || show[0], q);
      frame(q);
      if (part) dimEnd(len - t);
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

/* 只导出一段时，声音开头淡入、结尾淡出，画面最后也渐暗 */
function fadeTo(c, to, t0, len, on) {
  const v = c.createGain();
  v.connect(to);
  if (on) {
    v.gain.setValueAtTime(0, t0);
    v.gain.linearRampToValueAtTime(1, t0 + 0.12);
    v.gain.setValueAtTime(1, Math.max(t0 + 0.13, t0 + len - 0.9));
    v.gain.linearRampToValueAtTime(0, t0 + len);
  }
  return v;
}
function dimEnd(left) {
  if (left < 0.6) {
    g.save();
    g.globalAlpha = 1 - Math.max(0, left) / 0.6;
    g.fillStyle = '#000000';
    g.fillRect(0, 0, cv.width, cv.height);
    g.restore();
  }
}
/* 自动挑高潮：优先副歌里声音最大的一次，从一句的开头起，在一句的结尾收 */
function pickClip(len) {
  if (!show.length) return null;
  const secs = [...new Set(show.map(x => x.sec))].map(id => show.filter(x => x.sec === id)),
    e = s => {
      let v = 0,
        n = 0;
      for (let i = (s[0].t * 100) | 0; i < Math.min(peaks.length, (s[0].t + len) * 100); i += 5) {
        v += peaks[i];
        n++;
      }
      return n ? v / n : 0;
    },
    C = secs.filter(s => s[0].cho),
    L = (C.length ? C : secs).filter(s => s[0].t + len * 0.6 < dur),
    b = (L.length ? L : secs).sort((p, q) => e(q) - e(p))[0],
    a = Math.max(0, b[0].t - 0.45);
  const z = show
    .filter(x => x.t >= b[0].t && x.W[x.W.length - 1].t + 0.7 <= a + len)
    .map(x => Math.min(x.end, a + len))
    .pop();
  return { a, b: Math.min(dur, z && z - a >= Math.min(12, len * 0.7) ? z : a + len) };
}
