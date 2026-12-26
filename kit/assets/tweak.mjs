// tweak(svg, { x, y, scale, flip, colors }): resize, mirror or recolour any drawing without touching its code.
// (x, y) is the point that stays put (the feet or base); colors maps lowercase 6-digit hex to a new colour.
export function tweak(svg, { x = 0, y = 0, scale = 1, flip = false, colors } = {}) {
  const out = colors ? svg.replace(/#[0-9a-fA-F]{6}\b/g, (c) => colors[c.toLowerCase()] ?? c) : svg;
  if (scale === 1 && !flip) return out;
  return `<g transform="translate(${x},${y}) scale(${flip ? -scale : scale},${scale}) translate(${-x},${-y})">${out}</g>`;
}
