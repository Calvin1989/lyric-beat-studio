/* 把对好的歌词存成字幕文件。srt 剪映、必剪、B 站、YouTube 都认；ass 带逐字变色；lrc 给音乐播放器用 */
const clockOf = (t, n) => {
  const u = 10 ** n,
    v = Math.max(0, Math.round(t * u)),
    p = (x, k = 2) => String(x).padStart(k, '0');
  return { h: p(Math.floor(v / u / 3600)), m: p(Math.floor(v / u / 60) % 60), s: p(Math.floor(v / u) % 60), f: p(v % u, n) };
};
/* 每句：开始、结束、词、译文、第几段、谁唱，set 是结尾有没有定过。给了 clip 就只要这一段，时间从 0 算起，和导出的片段对得上，绝不超出这一段。
   在片段边上只露出一眨眼的句子不要 */
const subLines = (clip, withTr = true, original = false) => {
  const a = clip ? clip.a : 0,
    b = clip ? Math.min(clip.b, dur) : dur,
    offset = original ? a + (S.seg?.a || 0) : 0;
  return show
    .filter(x => Math.min(x.end, b) - Math.max(x.t, a) >= Math.min(0.2, x.end - x.t) - 1e-6 && x.t < b)
    .map(x => {
      const t = Math.max(0, x.t - a),
        e = S.lines[x.i].e,
        /* 自己定过结束时间的，再短也照着来；推算出来的至少停 0.3 秒 */
        end = Math.min(b - a, e != null ? Math.max(x.t + 0.05, e + S.off) - a : Math.max(t + 0.3, x.end - a));
      return {
        t: t + offset,
        end: end + offset,
        set: e != null,
        W: x.W.map(w => ({ ...w, t: clamp(w.t - a, 0, end) + offset })),
        text: S.lines[x.i].text,
        br: S.lines[x.i].br,
        tr: withTr ? S.lines[x.i].tr || '' : '',
        sec: x.sec,
        who: S.lines[x.i].who ?? 0
      };
    });
};
/* 一句里第 k 个词唱到几秒：到下一个词为止。最后一个词，结尾定过的唱到结尾，没定过的最多算 0.9 秒 */
const wordEnd = (x, k) => (x.W[k + 1] ? x.W[k + 1].t : x.set ? x.end : Math.min(x.end, x.W[k].t + 0.9));
/* word 为真的，存着每个字的时间；noTr 是放不了译文的 */
const SUBS = {
  srt: {
    n: 'SRT 字幕，剪映、B 站、YouTube 都能导入',
    ext: '.srt',
    make: L => {
      const c = t => (({ h, m, s, f }) => `${h}:${m}:${s},${f}`)(clockOf(t, 3));
      return L.map((x, i) => `${i + 1}\n${c(x.t)} --> ${c(x.end)}\n${withBreaks(x)}${x.tr ? '\n' + x.tr : ''}\n`).join('\n');
    }
  },
  ass: {
    n: 'ASS 字幕，逐字变色',
    ext: '.ass',
    word: true,
    /* w、h 是视频的尺寸，字号和位置按它来 */
    make: (L, w_, h_) => {
      const c = t => (({ h, m, s, f }) => `${+h}:${m}:${s}.${f}`)(clockOf(t, 2)),
        safe = s => s.replace(/[{}]/g, '').replace(/\\/g, '/').replace(/\n/g, ' '),
        cs = t => Math.round(t * 100),
        z = Math.round(Math.min(w_, h_) * 0.074),
        body = x => {
          let at = cs(x.t);
          return x.W.map((w, i) => {
            const e = cs(wordEnd(x, i)),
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
    n: 'LRC 歌词，音乐平台和播放器用',
    ext: '.lrc',
    make: L => L.map(x => `[${stamp(x.t)}]${x.text}${x.tr ? `\n[${stamp(x.t)}]${x.tr}` : ''}`).join('\n')
  },
  /* 网易云的双语歌词是译文跟在同一行后面，不是另起一行 */
  lrc2: {
    n: 'LRC 双语歌词，译文跟在同一行，网易云用',
    ext: '.lrc',
    pair: true,
    make: L => L.map(x => `[${stamp(x.t)}]${x.text}${x.tr ? ' ' + x.tr : ''}`).join('\n')
  },
  wlrc: {
    n: 'LRC 歌词，每个词都有时间',
    ext: '.lrc',
    word: true,
    make: L =>
      L.map(
        x =>
          `[${stamp(x.t)}]${x.W.map(q => (q.sp ? ' ' : '') + '<' + stamp(q.t) + '>' + q.w).join('')}${x.tr ? `\n[${stamp(x.t)}]${x.tr}` : ''}`
      ).join('\n')
  },
  ttml: {
    n: 'TTML 歌词，Apple Music 那种逐字的',
    ext: '.ttml',
    word: true,
    make: L => ttmlOf(L)
  },
  yrc: {
    n: 'YRC 歌词，网易云那种逐字的',
    ext: '.yrc',
    word: true,
    noTr: true,
    /* [行开始,多长](字开始,多长,0)字……，单位是毫秒 */
    make: L => {
      const ms = t => Math.round(t * 1000);
      return L.map(
        x =>
          `[${ms(x.t)},${ms(x.end) - ms(x.t)}]` +
          x.W.map((w, k) => `(${ms(w.t)},${ms(wordEnd(x, k)) - ms(w.t)},0)${w.w}${x.W[k + 1]?.sp ? ' ' : ''}`).join('')
      ).join('\n');
    }
  }
};
/* TTML：一段一个 div，一句一个 p，一个词一个 span。谁唱写成 v1、v2，合唱是 v1000 */
function ttmlOf(L) {
  const c = t => (({ h, m, s, f }) => `${+h * 60 + +m}:${s}.${f}`)(clockOf(t, 3)),
    safe = s => s.replace(/[&<>"]/g, q => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[q]),
    lang = s => (/[\u3040-\u30ff]/.test(s) ? 'ja' : /[\uac00-\ud7af]/.test(s) ? 'ko' : cjn(s) ? 'zh-CN' : 'en'),
    WHO = ['v1', 'v2', 'v1000'],
    span = (a, z, s) => `<span begin="${c(a)}" end="${c(z)}">${safe(s)}</span>`,
    line = (x, n) =>
      `<p begin="${c(x.t)}" end="${c(x.end)}" ttm:agent="${WHO[x.who]}" itunes:key="L${n + 1}">` +
      x.W.map((w, k) => (k && w.sp ? ' ' : '') + span(w.t, wordEnd(x, k), w.w)).join('') +
      (x.tr ? `<span ttm:role="x-translation" xml:lang="${lang(x.tr)}">${safe(x.tr)}</span>` : '') +
      '</p>',
    used = [...new Set([0, ...L.map(x => x.who)])].sort(),
    parts = [];
  L.forEach((x, n) => {
    if (!n || x.sec !== L[n - 1].sec) parts.push([]);
    lastOf(parts).push([x, n]);
  });
  return (
    `<tt xmlns="http://www.w3.org/ns/ttml" xmlns:ttm="http://www.w3.org/ns/ttml#metadata" xmlns:itunes="http://music.apple.com/lyric-ttml-internal" itunes:timing="Word" xml:lang="${lang(L.map(x => x.text).join(''))}">` +
    `<head><metadata>${S.ttl ? `<ttm:title>${safe(S.ttl)}</ttm:title>` : ''}` +
    used.map(k => `<ttm:agent type="${k === 2 ? 'group' : 'person'}" xml:id="${WHO[k]}"/>`).join('') +
    `</metadata></head><body dur="${c(L.length ? lastOf(L).end : 0)}">` +
    parts.map(P => `<div begin="${c(P[0][0].t)}" end="${c(lastOf(P)[0].end)}">${P.map(q => line(...q)).join('')}</div>`).join('') +
    '</body></tt>'
  );
}
