/* 自动对齐的核心，在后台线程里运行：
   歌曲 -> 梅尔频谱 -> 语音识别小模型 -> 用给定歌词做 CTC 维特比对齐。
   英文用 NVIDIA NeMo Conformer-CTC small（CC BY 4.0），中文用 k2-fsa Zipformer CTC small（Apache 2.0）；中英混唱时两个都听。
   这里写成函数，运行时转成文本放进 Worker，这样直接双击 index.html 也能用。 */
const ALIGNER_SRC =
  '(' +
  function (ort) {
    let sep,
      mem = null;
    const M = {}; /* M.en、M.zh：各自的 ses 模型、tokens 词表、ids 词表反查 */
    const post = (type, data) => self.postMessage({ type, ...data });
    /* 听歌是一小段一小段算的，每算完一段看一眼：hold 先停着等，halt 不要了 */
    let hold = false,
      halt = false;
    const rest = ms => new Promise(r => setTimeout(r, ms));
    async function breathe() {
      await rest(0);
      while (hold && !halt) await rest(80);
      if (halt) throw Error('stopped');
    }
    const mel = (() => {
      const L = Math.log(6.4),
        hz = m => (m < 15 ? (m * 200) / 3 : 1000 * Math.exp(((m - 15) * L) / 27)),
        mm = 15 + (Math.log(8) * 27) / L;
      const p = Array.from({ length: 82 }, (_, i) => hz((mm * i) / 81)),
        W = [];
      for (let i = 0; i < 80; i++) {
        const r = [];
        for (let k = 0; k < 257; k++) {
          const f = k * 31.25,
            v = Math.min((f - p[i]) / (p[i + 1] - p[i]), (p[i + 2] - f) / (p[i + 2] - p[i + 1]));
          if (v > 0) r.push([k, (v * 2) / (p[i + 2] - p[i])]);
        }
        W.push(r);
      }
      return W;
    })();
    function fft(re, im) {
      const n = re.length;
      for (let i = 1, j = 0; i < n; i++) {
        let b = n >> 1;
        for (; j & b; b >>= 1) j ^= b;
        j ^= b;
        if (i < j) {
          let t = re[i];
          re[i] = re[j];
          re[j] = t;
          t = im[i];
          im[i] = im[j];
          im[j] = t;
        }
      }
      for (let s = 2; s <= n; s <<= 1) {
        const h = s >> 1;
        for (let k = 0; k < h; k++) {
          const c = Math.cos((-2 * Math.PI * k) / s),
            d = Math.sin((-2 * Math.PI * k) / s);
          for (let i = k; i < n; i += s) {
            const q = i + h,
              x = re[q] * c - im[q] * d,
              y = re[q] * d + im[q] * c;
            re[q] = re[i] - x;
            im[q] = im[i] - y;
            re[i] += x;
            im[i] += y;
          }
        }
      }
    }
    function features(x) {
      const n = Math.floor(x.length / 160) + 1,
        F = new Float32Array(n * 80),
        re = new Float64Array(512),
        im = new Float64Array(512),
        P = new Float64Array(257);
      for (let t = 0; t < n; t++) {
        for (let k = 0; k < 512; k++) {
          const w = k - 56,
            i = t * 160 - 256 + k;
          re[k] =
            w >= 0 && w < 400 && i >= 0 && i < x.length
              ? (x[i] - (i ? 0.97 * x[i - 1] : 0)) * (0.5 - 0.5 * Math.cos((2 * Math.PI * w) / 399))
              : 0;
          im[k] = 0;
        }
        fft(re, im);
        for (let k = 0; k < 257; k++) P[k] = re[k] * re[k] + im[k] * im[k];
        for (let i = 0; i < 80; i++) {
          let s = 0;
          for (const [k, v] of mel[i]) s += P[k] * v;
          F[t * 80 + i] = Math.log(s + 2 ** -24);
        }
      }
      return { F, n };
    }
    /* 人声分离（Spleeter 2stems 的人声网络，MIT）：输入 44.1kHz 双声道，输出 16kHz 单声道人声 */
    async function vocals(L, R, on) {
      const N = 4096,
        H = 1024,
        F = 1024,
        n = Math.floor(L.length / H) + 1,
        win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)),
        y = new Float32Array(L.length + N),
        nw = new Float32Array(L.length + N),
        re = new Float64Array(N),
        im = new Float64Array(N),
        B = 512,
        total = Math.ceil(n / B);
      const tw = [
        Float64Array.from({ length: N / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / N)),
        Float64Array.from({ length: N / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / N))
      ];
      const go = dir => {
        for (let i = 1, j = 0; i < N; i++) {
          let b = N >> 1;
          for (; j & b; b >>= 1) j ^= b;
          j ^= b;
          if (i < j) {
            let t = re[i];
            re[i] = re[j];
            re[j] = t;
            t = im[i];
            im[i] = im[j];
            im[j] = t;
          }
        }
        for (let s = 2; s <= N; s <<= 1) {
          const h = s >> 1,
            st = N / s;
          for (let i = 0; i < N; i += s)
            for (let k = 0, w = 0; k < h; k++, w += st) {
              const c = tw[0][w],
                d = -dir * tw[1][w],
                a = i + k,
                q = a + h,
                x = re[q] * c - im[q] * d,
                z = re[q] * d + im[q] * c;
              re[q] = re[a] - x;
              im[q] = im[a] - z;
              re[a] += x;
              im[a] += z;
            }
        }
      };
      for (let c = 0; c < total; c++) {
        const X = new Float32Array(2 * B * F),
          Z = new Float32Array(B * F * 4),
          m = Math.min(B, n - c * B);
        for (let t = 0; t < m; t++) {
          const o = (c * B + t) * H - N / 2;
          for (let i = 0; i < N; i++) {
            const q = o + i,
              v = q >= 0 && q < L.length;
            re[i] = v ? L[q] * win[i] : 0;
            im[i] = v ? R[q] * win[i] : 0;
          }
          go(1);
          for (let k = 0; k < F; k++) {
            const j = (N - k) & (N - 1),
              ar = (re[k] + re[j]) / 2,
              ai = (im[k] - im[j]) / 2,
              br = (im[k] + im[j]) / 2,
              bi = (re[j] - re[k]) / 2,
              p = t * F + k;
            Z[p * 4] = ar;
            Z[p * 4 + 1] = ai;
            Z[p * 4 + 2] = br;
            Z[p * 4 + 3] = bi;
            X[p] = Math.hypot(ar, ai);
            X[B * F + p] = Math.hypot(br, bi);
          }
        }
        const v = Object.values(await sep.run({ x: new ort.Tensor('float32', X, [2, 1, B, F]) }))[0].data;
        for (let t = 0; t < m; t++) {
          re.fill(0);
          im.fill(0);
          for (let k = 0; k < F; k++) {
            const p = t * F + k,
              a = Math.min(1, v[p] / (X[p] + 1e-6)) ** 2 / 2,
              b = Math.min(1, v[B * F + p] / (X[B * F + p] + 1e-6)) ** 2 / 2;
            re[k] = Z[p * 4] * a + Z[p * 4 + 2] * b;
            im[k] = Z[p * 4 + 1] * a + Z[p * 4 + 3] * b;
            if (k) {
              re[N - k] = re[k];
              im[N - k] = -im[k];
            }
          }
          go(-1);
          const o = (c * B + t) * H;
          for (let i = 0; i < N; i++) {
            y[o + i] += (re[i] / N) * win[i];
            nw[o + i] += win[i] * win[i];
          }
        }
        on((c + 1) / total);
        await breathe();
      }
      for (let i = 0; i < y.length; i++) y[i] /= Math.max(nw[i], 1e-6);
      /* 44.1kHz -> 16kHz：加窗 sinc 低通 */
      const M = Math.floor((L.length * 160) / 441),
        o = new Float32Array(M),
        K = 40,
        fc = 7600 / 22050;
      for (let i = 0; i < M; i++) {
        const p = (i * 441) / 160,
          b = Math.floor(p);
        let s = 0;
        for (let j = b - K; j <= b + K; j++) {
          if (j < 0 || j >= L.length) continue;
          const d = j - p,
            w = 0.5 + 0.5 * Math.cos((Math.PI * d) / (K + 1));
          s += y[j + N / 2] * w * (Math.abs(d) < 1e-9 ? fc : Math.sin(Math.PI * fc * d) / (Math.PI * d));
        }
        o[i] = s;
      }
      return o;
    }
    /* 中文模型用的是 Kaldi 的特征：povey 窗、每帧去直流 */
    const melZ = (() => {
      const m = f => 1127 * Math.log(1 + f / 700),
        a = m(20),
        d = (m(7600) - a) / 81,
        W = [];
      for (let i = 0; i < 80; i++) {
        const r = [],
          l = a + i * d,
          c = l + d,
          h = c + d;
        for (let k = 0; k < 256; k++) {
          const q = m(k * 31.25),
            v = Math.min((q - l) / (c - l), (h - q) / (h - c));
          if (v > 0) r.push([k, v]);
        }
        W.push(r);
      }
      return W;
    })();
    function featuresZ(x) {
      const n = Math.floor((x.length + 80) / 160),
        F = new Float32Array(n * 80),
        re = new Float64Array(512),
        im = new Float64Array(512),
        P = new Float64Array(257),
        w = Float64Array.from({ length: 400 }, (_, i) => (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 399)) ** 0.85),
        y = new Float64Array(400),
        L = x.length;
      for (let t = 0; t < n; t++) {
        let m = 0;
        for (let k = 0; k < 400; k++) {
          let i = t * 160 - 120 + k;
          if (i < 0) i = -i;
          if (i >= L) i = 2 * L - 2 - i;
          y[k] = x[Math.max(0, i)] || 0;
          m += y[k];
        }
        m /= 400;
        re.fill(0);
        im.fill(0);
        for (let k = 0; k < 400; k++) re[k] = (y[k] - m - 0.97 * (y[k ? k - 1 : 0] - m)) * w[k];
        fft(re, im);
        for (let k = 0; k < 257; k++) P[k] = re[k] * re[k] + im[k] * im[k];
        for (let i = 0; i < 80; i++) {
          let s = 0;
          for (const [k, v] of melZ[i]) s += P[k] * v;
          F[t * 80 + i] = Math.log(Math.max(s, 1.1920929e-7));
        }
      }
      return { F, n };
    }
    async function logitsZ(x, on) {
      const { F, n } = featuresZ(x),
        V = M.zh.tokens.length,
        out = new Float32Array((Math.floor(n / 4) + 8) * V).fill(-30),
        CH = 2400,
        OV = 400,
        total = Math.max(1, Math.ceil((n - OV) / (CH - OV)));
      for (let t = 0; t < out.length; t += V) out[t] = 0;
      for (let st = 0, c = 0; ; st += CH - OV, c++) {
        const m = Math.min(CH, n - st);
        if (m >= 60) {
          const r = await M.zh.ses.run({
              x: new ort.Tensor('float32', F.slice(st * 80, (st + m) * 80), [1, m, 80]),
              x_lens: new ort.Tensor('int64', BigInt64Array.from([BigInt(m)]), [1])
            }),
            y = r.log_probs,
            T = y.dims[1],
            a0 = st ? OV / 8 : 0,
            b = st / 4;
          for (let t = a0; t < T; t++)
            if ((b + t + 1) * V <= out.length) out.set(y.data.subarray(t * V, (t + 1) * V), (b + t) * V);
        }
        on((c + 1) / total);
        await breathe();
        if (st + CH >= n) break;
      }
      return { lp: out, T: Math.floor(n / 4) };
    }
    async function logits(x, on) {
      const { F, n } = features(x),
        V = M.en.tokens.length,
        out = new Float32Array((Math.floor(n / 4) + 8) * V),
        CH = 2400,
        OV = 400,
        total = Math.max(1, Math.ceil((n - OV) / (CH - OV)));
      for (let st = 0, c = 0; ; st += CH - OV, c++) {
        const m = Math.min(CH, n - st),
          X = new Float32Array(80 * m);
        for (let i = 0; i < 80; i++) {
          let a = 0,
            b = 0;
          for (let t = 0; t < m; t++) a += F[(st + t) * 80 + i];
          a /= m;
          for (let t = 0; t < m; t++) b += (F[(st + t) * 80 + i] - a) ** 2;
          b = Math.sqrt(b / m) + 1e-5;
          for (let t = 0; t < m; t++) X[i * m + t] = (F[(st + t) * 80 + i] - a) / b;
        }
        const r = await M.en.ses.run({
            audio_signal: new ort.Tensor('float32', X, [1, 80, m]),
            length: new ort.Tensor('int64', BigInt64Array.from([BigInt(m)]), [1])
          }),
          y = r.logprobs,
          T = y.dims[1],
          a0 = st ? OV / 8 : 0,
          b = st / 4;
        for (let t = a0; t < T; t++) if ((b + t + 1) * V <= out.length) out.set(y.data.subarray(t * V, (t + 1) * V), (b + t) * V);
        on((c + 1) / total);
        await breathe();
        if (st + CH >= n) break;
      }
      return { lp: out, T: Math.floor(n / 4) };
    }
    const ONES =
        'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
          ' '
        ),
      TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
    const num = n =>
      n < 20
        ? ONES[n]
        : n < 100
          ? TENS[(n / 10) | 0] + (n % 10 ? ' ' + ONES[n % 10] : '')
          : [...String(n)].map(d => ONES[d]).join(' ');
    function tokEn(w) {
      const r = [],
        ids = M.en.ids;
      for (let p of w
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[’‘]/g, "'")
        .replace(/&/g, ' and ')
        .replace(/\d+/g, d => ' ' + num(+d) + ' ')
        .replace(/[^a-z' ]/g, ' ')
        .split(' ')) {
        p = p.replace(/^'+|'+$/g, '');
        if (!p) continue;
        p = '▁' + p;
        while (p) {
          let k = p.length;
          while (k && !ids.has(p.slice(0, k))) k--;
          if (k) r.push(ids.get(p.slice(0, k)));
          p = p.slice(k || 1);
        }
      }
      return r;
    }
    /* 中文词表把每个字拆成 3 个字节，再各用一个符号表示 */
    const BYTE = [
      [256, 32],
      [32, 95],
      [288, 18],
      [308, 11],
      [321, 8],
      [330, 53],
      [384, 39]
    ].flatMap(([a, n]) => Array.from({ length: n }, (_, i) => String.fromCharCode(a + i)));
    function setZh(d) {
      const ids = new Map(d.tokens.map((t, i) => [t, i])),
        one = c => ids.get('▁' + [...new TextEncoder().encode(c)].map(b => BYTE[b]).join('')),
        same = new Map();
      /* 唱歌时听不出声调，所以同音字都算对；繁体字也靠读音对上 */
      for (const q of d.same.split(' ')) {
        const s = [...new Set([...q].map(one).filter(i => i != null))];
        for (const c of q) same.set(c, s);
      }
      M.zh = { tokens: d.tokens, ids, one, same };
    }
    function tokZh(c) {
      const o = M.zh.one(c),
        s = M.zh.same.get(c) || [];
      if (s.length) return [o != null && !s.includes(o) ? [...s, o] : s];
      if (o != null) return [[o]];
      const r = [];
      let p = '▁' + [...new TextEncoder().encode(c)].map(b => BYTE[b]).join('');
      while (p) {
        let k = p.length;
        while (k && !M.zh.ids.has(p.slice(0, k))) k--;
        if (k) r.push([M.zh.ids.get(p.slice(0, k))]);
        p = p.slice(k || 1);
      }
      return r;
    }
    /* 一个词变成一串词元，每个词元是一组可以互换的编号。z 表示用中文模型对的 */
    function tok(w) {
      const h = mem.langs.includes('zh') && w.replace(/\d/g, d => '零一二三四五六七八九'[d]).match(/[\u3400-\u9fff]/g);
      if (h) return { z: true, q: h.flatMap(tokZh) };
      return { q: mem.langs.includes('en') ? tokEn(w).map(i => [i + mem.en]) : [] };
    }
    /* prior：每个词大概在第几秒（可以是 null），sg：允许偏离多少秒。用来把“你点的位置”或“你给的头尾”作为提示。
   LATE：中文模型报出一个字的时间比真正开口早一点，补回来 */
    const LATE = 0.05;
    function viterbi({ lp, T }, words, prior, sg = 0.2) {
      const V = mem.V,
        id = [],
        ow = [],
        pr = [],
        zh = [],
        blk = mem.blk,
        sets = new Map(),
        cost = [];
      const col = q => {
        const k = q.join();
        let c = sets.get(k);
        if (c == null) {
          c = cost.length;
          const u = new Uint8Array(T);
          for (let t = 0; t < T; t++) {
            let v = 255;
            const o = t * V;
            for (const i of q) if (lp[o + i] < v) v = lp[o + i];
            u[t] = v;
          }
          cost.push(u);
          sets.set(k, c);
        }
        return c;
      };
      words.forEach((w, i) => {
        const { z, q } = tok(w);
        zh[i] = !!z;
        q.forEach((t, k) => {
          id.push(col(t));
          ow.push(i);
          pr.push(!k && prior && prior[i] != null ? (prior[i] - (z ? LATE : 0)) * 25 : NaN);
        });
      });
      const n = id.length,
        N = 2 * n + 1;
      if (!n || T < n) return null;
      const B = new Uint8Array(T * N),
        bl = col([blk]),
        S2 = 2 * (sg * 25) ** 2,
        P = (j, t) => (pr[j] === pr[j] ? -((t - pr[j]) ** 2) / S2 : 0);
      let D = new Float64Array(N).fill(-1e12),
        E = new Float64Array(N);
      D[0] = -cost[bl][0] / 8;
      D[1] = -cost[id[0]][0] / 8 + P(0, 0);
      for (let t = 1; t < T; t++) {
        const z = -cost[bl][t] / 8;
        for (let j = 0; j < N; j++) {
          let v = D[j],
            k = 0;
          if (j & 1) {
            const q = j >> 1,
              e = P(q, t);
            if (D[j - 1] + e > v) {
              v = D[j - 1] + e;
              k = 1;
            }
            if (q && id[q] !== id[q - 1] && D[j - 2] + e > v) {
              v = D[j - 2] + e;
              k = 2;
            }
            E[j] = v - cost[id[q]][t] / 8;
          } else {
            if (j && D[j - 1] > v) {
              v = D[j - 1];
              k = 1;
            }
            E[j] = v + z;
          }
          B[t * N + j] = k;
        }
        [D, E] = [E, D];
      }
      let j = D[N - 1] >= D[N - 2] ? N - 1 : N - 2;
      const st = Array(words.length).fill(null),
        sc = Array(words.length).fill(-32);
      for (let t = T - 1; t >= 0; t--) {
        if (j & 1) {
          const w = ow[j >> 1];
          st[w] = t * 0.04 + (zh[w] ? LATE : 0);
          sc[w] = Math.max(sc[w], -cost[id[j >> 1]][t] / 8);
        }
        j -= B[t * N + j];
      }
      return { st, sc };
    }
    /* 两种语言都听时，把两份结果并排放在一起：前面是中文词表，后面是英文词表，停顿取两者平均 */
    function layout(langs) {
      const z = M.zh ? M.zh.tokens.length : 0,
        e = M.en.tokens.length;
      return langs === 'zh'
        ? { V: z, blk: 0, en: 0 }
        : langs === 'en'
          ? { V: e, blk: e - 1, en: 0 }
          : { V: z + e, blk: 0, en: z };
    }
    const KEEP = { en: 0.15, zh: 0.5 }; /* 原曲占多少，其余看分离出来的人声 */
    /* 分出来的人声留一份，压成 16 位，给“只听人声”用 */
    const small = x => Int16Array.from(x, v => Math.max(-1, Math.min(1, v)) * 32767);
    async function hearSong(d) {
      halt = false;
      const Ls = d.langs.split('+'),
        P = (s, a, b) => v => post('progress', { s, v: a + (b - a) * v }),
        two = Ls.length > 1,
        run = (l, x, on) => (l === 'zh' ? logitsZ : logits)(x, on),
        A = [],
        B = [];
      for (const [i, l] of Ls.entries())
        A.push(await run(l, d.x, P('正在听歌', (0.25 * i) / Ls.length, (0.25 * (i + 1)) / Ls.length)));
      const v = await vocals(d.L, d.R, P('正在分离人声', 0.25, two ? 0.6 : 0.7)),
        a0 = two ? 0.6 : 0.7;
      for (const [i, l] of Ls.entries())
        B.push(await run(l, v, P('正在听人声', a0 + ((1 - a0) * i) / Ls.length, a0 + ((1 - a0) * (i + 1)) / Ls.length)));
      /* 以人声为主、原曲为辅合起来，再压成每格一个字节：听一遍的结果只有几兆，可以存下来，以后不用重听 */
      const T = Math.min(...A.map(q => q.T), ...B.map(q => q.T)),
        Y = layout(d.langs),
        q = new Uint8Array(T * Y.V),
        bp = two && new Float64Array(T);
      Ls.forEach((l, i) => {
        const V = M[l].tokens.length,
          k = KEEP[l],
          off = two && l === 'en' ? Y.en : 0,
          a = A[i].lp,
          b = B[i].lp,
          blk = l === 'zh' ? 0 : V - 1;
        for (let t = 0; t < T; t++)
          for (let j = 0; j < V; j++) {
            const p = k * Math.exp(a[t * V + j]) + (1 - k) * Math.exp(b[t * V + j]);
            if (two && j === blk) bp[t] += p / 2;
            q[t * Y.V + off + j] = Math.min(255, Math.round(-8 * Math.log(p + 1e-14)));
          }
      });
      if (two) for (let t = 0; t < T; t++) q[t * Y.V] = Math.min(255, Math.round(-8 * Math.log(bp[t] + 1e-14)));
      mem = { key: d.key, langs: d.langs, lp: q, T, ...Y };
      return v;
    }
    /* 模型是压缩后的文字，在这里解开，页面不会卡 */
    async function unpack(parts) {
      const st = new Blob(
        parts.map(p => {
          const b = atob(p),
            u = new Uint8Array(b.length);
          for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
          return u;
        })
      )
        .stream()
        .pipeThrough(new DecompressionStream('gzip'));
      return new Uint8Array(await new Response(st).arrayBuffer());
    }
    self.onmessage = async e => {
      const d = e.data;
      if (d.type === 'hold' || d.type === 'go' || d.type === 'stop') {
        hold = d.type === 'hold';
        if (d.type === 'stop') halt = true;
        return;
      }
      try {
        if (d.type === 'init') {
          M.en = { tokens: d.tokens, ids: new Map(d.tokens.map((t, i) => [t, i])) };
          post('ready');
        } else if (d.type === 'zh') {
          setZh(d);
          post('ready');
        } else if (d.type === 'model') {
          ort.env.wasm.numThreads = 1;
          if (d.wasm) ort.env.wasm.wasmBinary = (await unpack(d.wasm)).buffer;
          const load = async m => ort.InferenceSession.create(await unpack(m), { executionProviders: ['wasm'] });
          if (d.sep) sep = await load(d.sep);
          if (d.en) M.en.ses = await load(d.en);
          if (d.zh) M.zh.ses = await load(d.zh);
          post('ready');
        } else if (d.type === 'recall') {
          mem = { key: d.key, langs: d.langs, lp: new Uint8Array(d.lp), T: d.T, ...layout(d.langs) };
          post('ready');
        } else if (d.type === 'hear') {
          const v = await hearSong(d);
          post('done', { keep: d.keep ? mem.lp.slice() : null, T: mem.T, voc: small(v) });
        } else if (d.type === 'vocals') {
          halt = false;
          post('done', { voc: small(await vocals(d.L, d.R, v => post('progress', { s: '正在分离人声', v }))) });
        } else {
          if (d.x) await hearSong(d);
          if (!mem || mem.key !== d.key || !d.langs.split('+').every(l => mem.langs.includes(l))) {
            post('done', { miss: true });
            return;
          }
          const V = mem.V;
          post('done', {
            langs: mem.langs,
            T: mem.T,
            r: d.jobs.map(({ words, a, b, prior, sg }) => {
              const f = Math.max(0, Math.floor(a * 25)),
                e = Math.min(mem.T, Math.ceil(b * 25)),
                r =
                  e > f &&
                  viterbi(
                    { lp: mem.lp.subarray(f * V, e * V), T: e - f },
                    words,
                    prior && prior.map(t => (t == null ? null : t - f * 0.04)),
                    sg
                  );
              return r ? { st: r.st.map(t => (t == null ? null : t + f * 0.04)), sc: r.sc } : null;
            })
          });
        }
      } catch (x) {
        post('error', { m: String((x && x.message) || x) });
      }
    };
  } +
  ')(ort)';
