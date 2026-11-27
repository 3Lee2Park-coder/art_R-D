/** 영역 평균 휘도로 글자색 결정 */

export function regionAverageLuminance(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): number {
  const sx = Math.max(0, Math.floor(x));
  const sy = Math.max(0, Math.floor(y));
  const sw = Math.max(1, Math.floor(w));
  const sh = Math.max(1, Math.floor(h));
  try {
    const { data } = ctx.getImageData(sx, sy, sw, sh);
    let sum = 0;
    let n = 0;
    for (let i = 0; i < data.length; i += 16) {
      const a = data[i + 3]!;
      if (a < 128) continue;
      sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
      n++;
    }
    return n ? sum / n : 128;
  } catch {
    return 128;
  }
}

export function textColorForLuminance(lum: number) {
  return lum > 150 ? "#1A1A1A" : "#F7F4EE";
}
