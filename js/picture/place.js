/* 歌词的位置和大小。每种画幅各记各的 */
const HOLD = { x: 0, y: 0, s: 1 },
  rk = () => shapeOf() + S.mode;
const posOf = L => {
  const x = L && S.lines[L.i];
  return (x && x.pos && x.pos[rk()]) || HOLD;
};
