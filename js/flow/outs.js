/* 一首歌的几个成片版本：横屏整首、竖屏副歌……歌词和时间只有一份，每个版本记自己的画幅、片段和样子 */
const outNow = () => ({ ratio: S.ratio, clip: S.clip && { ...S.clip }, look: structuredClone(Object.fromEntries(LOOK_KEYS.map(k => [k, S[k]]))) }),
  /* 手上改的先记回现在这个版本 */
  syncOut = () => {
    if (S.outs.length) S.outs[S.out] = outNow();
  };
/* 换到第 k 个版本，只换数据 */
function turnOut(k) {
  syncOut();
  const { look, ...o } = structuredClone(S.outs[k]);
  Object.assign(S, o, look, { out: k });
}
