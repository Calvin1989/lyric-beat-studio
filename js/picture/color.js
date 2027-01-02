/* 颜色换算：按眼睛看到的深浅来比，不按数值比 */
const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
function toLab([r, g_, b]) {
  r = lin(r);
  g_ = lin(g_);
  b = lin(b);
  const l = Math.cbrt(0.4122 * r + 0.5363 * g_ + 0.0515 * b),
    m = Math.cbrt(0.2119 * r + 0.6807 * g_ + 0.1074 * b),
    s = Math.cbrt(0.0883 * r + 0.2817 * g_ + 0.63 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}
/* '#rrggbb' 变成三个数 */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
  isLight = c => toLab(hex(c))[0] > 0.72,
  /* 同一种颜色压暗到几成 */
  darker = (c, k) => `rgb(${hex(c).map(v => Math.round(v * k))})`;
