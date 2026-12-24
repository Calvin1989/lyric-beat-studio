/* 把对好的歌词存成字幕文件。srt 剪映、必剪、B 站、YouTube 都认；ass 带逐字变色；lrc 给音乐播放器用 */
const clockOf = (t, n) => {
  const u = 10 ** n,
    v = Math.max(0, Math.round(t * u)),
    p = (x, k = 2) => String(x).padStart(k, '0');
  return { h: p(Math.floor(v / u / 3600)), m: p(Math.floor(v / u / 60) % 60), s: p(Math.floor(v / u) % 60), f: p(v % u, n) };
};
/* 每句：开始、结束、词、译文。给了 clip 就只要这一段，时间从 0 算起，和导出的片段对得上，绝不超出这一段。
   在片段边上只露出一眨眼的句子不要 */
const subLines = (clip, withTr = true) => {
  const a = clip ? clip.a : 0,
    b = clip ? Math.min(clip.b, dur) : dur;
  return show
    .filter(x => Math.min(x.end, b) - Math.max(x.t, a) >= Math.min(0.2, x.end - x.t) - 1e-6 && x.t < b)
    .map(x => {
      const t = Math.max(0, x.t - a),
        e = S.lines[x.i].e,
        /* 自己定过结束时间的，再短也照着来；推算出来的至少停 0.3 秒 */
        end = Math.min(b - a, e != null ? Math.max(x.t + 0.05, e + S.off) - a : Math.max(t + 0.3, x.end - a));
      return {
        t,
        end,
        W: x.W.map(w => ({ ...w, t: clamp(w.t - a, 0, end) })),
        text: S.lines[x.i].text,
        tr: withTr ? S.lines[x.i].tr || '' : ''
      };
    });
};
const SUBS = {
  srt: {
    n: 'SRT 字幕，剪映、B 站、YouTube 都能导入',
    ext: '.srt',
    make: L => {
      const c = t => (({ h, m, s, f }) => `${h}:${m}:${s},${f}`)(clockOf(t, 3));
      return L.map((x, i) => `${i + 1}\n${c(x.t)} --> ${c(x.end)}\n${x.text}${x.tr ? '\n' + x.tr : ''}\n`).join('\n');
    }
  },
  ass: {
    n: 'ASS 字幕，逐字变色',
    ext: '.ass',
    /* w、h 是视频的尺寸，字号和位置按它来 */
    make: (L, w_, h_) => {
      const c = t => (({ h, m, s, f }) => `${+h}:${m}:${s}.${f}`)(clockOf(t, 2)),
        safe = s => s.replace(/[{}]/g, '').replace(/\\/g, '/').replace(/\n/g, ' '),
        cs = t => Math.round(t * 100),
        z = Math.round(Math.min(w_, h_) * 0.074),
        body = x => {
          let at = cs(x.t);
          return x.W.map((w, i) => {
            const e = cs(i < x.W.length - 1 ? x.W[i + 1].t : Math.min(x.end, w.t + 0.9)),
              d = Math.max(1, e - at);
            at += d;
            return `{\\kf${d}}${i && w.sp ? ' ' : ''}${safe(w.w)}`;
          }).join('');
        };
      return [
        '[Script Info]',
        `Title: ${safe(S.ttl)}`,
        'ScriptType: v4.00+',
        'WrapStyle: 0',
        'ScaledBorderAndShadow: yes',
        `PlayResX: ${w_}`,
        `PlayResY: ${h_}`,
        '',
        '[V4+ Styles]',
        'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
        `Style: Lyric,Noto Sans SC,${z},&H004FCFFF,&H00FFFFFF,&H00201418,&H80000000,-1,0,0,0,100,100,0,0,1,4,1,2,60,60,${Math.round(h_ * 0.09)},1`,
        '',
        '[Events]',
        'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
        ...L.map(
          x =>
            `Dialogue: 0,${c(x.t)},${c(x.end)},Lyric,,0,0,0,,${body(x)}${x.tr ? `\\N{\\r\\fs${Math.round(z * 0.6)}\\1c&HFFFFFF&}${safe(x.tr)}` : ''}`
        ),
        ''
      ].join('\n');
    }
  },
  lrc: {
    n: 'LRC 歌词，一句一个时间',
    ext: '.lrc',
    make: L => L.map(x => `[${stamp(x.t)}]${x.text}${x.tr ? `\n[${stamp(x.t)}]${x.tr}` : ''}`).join('\n')
  },
  wlrc: {
    n: 'LRC 歌词，每个词都有时间',
    ext: '.lrc',
    make: L =>
      L.map(
        x =>
          `[${stamp(x.t)}]${x.W.map(q => (q.sp ? ' ' : '') + '<' + stamp(q.t) + '>' + q.w).join('')}${x.tr ? `\n[${stamp(x.t)}]${x.tr}` : ''}`
      ).join('\n')
  }
};
