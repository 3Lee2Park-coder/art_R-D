/** 클라이언트 색 추출 — median-cut. 흰·회색 벽 제외. */

export type Rgb = { r: number; g: number; b: number };

function luminance(c: Rgb) {
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

function chroma(c: Rgb) {
  return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
}

/** 전시장 벽·바닥에 가까운 흰·회색 */
export function isNearNeutral(c: Rgb) {
  if (luminance(c) > 230) return true;
  if (luminance(c) < 25) return true;
  return chroma(c) < 18;
}

function channelRange(pixels: Rgb[], ch: keyof Rgb) {
  let min = 255;
  let max = 0;
  for (const p of pixels) {
    const v = p[ch];
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return max - min;
}

function average(pixels: Rgb[]): Rgb {
  if (pixels.length === 0) return { r: 80, g: 80, b: 120 };
  let r = 0;
  let g = 0;
  let b = 0;
  for (const p of pixels) {
    r += p.r;
    g += p.g;
    b += p.b;
  }
  const n = pixels.length;
  return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) };
}

function medianCut(pixels: Rgb[], depth: number): Rgb[] {
  if (pixels.length === 0) return [];
  if (depth <= 0 || pixels.length <= 1) return [average(pixels)];
  const ranges = {
    r: channelRange(pixels, "r"),
    g: channelRange(pixels, "g"),
    b: channelRange(pixels, "b"),
  };
  const axis =
    ranges.r >= ranges.g && ranges.r >= ranges.b
      ? "r"
      : ranges.g >= ranges.b
        ? "g"
        : "b";
  const sorted = [...pixels].sort((a, b) => a[axis] - b[axis]);
  const mid = Math.floor(sorted.length / 2);
  return [
    ...medianCut(sorted.slice(0, mid), depth - 1),
    ...medianCut(sorted.slice(mid), depth - 1),
  ];
}

export function rgbToHex(c: Rgb) {
  return (
    "#" +
    [c.r, c.g, c.b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0"))
      .join("")
  );
}

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "").trim();
  if (h.length === 3) {
    return {
      r: parseInt(h[0] + h[0], 16),
      g: parseInt(h[1] + h[1], 16),
      b: parseInt(h[2] + h[2], 16),
    };
  }
  return {
    r: parseInt(h.slice(0, 2), 16) || 0,
    g: parseInt(h.slice(2, 4), 16) || 0,
    b: parseInt(h.slice(4, 6), 16) || 0,
  };
}

/** themeColor 이름으로 팔레트 칩(5–6) 생성 */
export function themeColorChips(themeHex: string, count = 6): string[] {
  const base = hexToRgb(themeHex);
  const chips: Rgb[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    chips.push({
      r: Math.round(base.r * (0.45 + 0.55 * (1 - t)) + 255 * t * 0.35),
      g: Math.round(base.g * (0.45 + 0.55 * (1 - t)) + 255 * t * 0.35),
      b: Math.round(base.b * (0.45 + 0.55 * (1 - t)) + 255 * t * 0.25),
    });
  }
  return chips.map(rgbToHex);
}

/**
 * ImageData에서 색 추출. 실패·빈 픽셀이면 null.
 * 브라우저 Canvas에서만 의미 있음.
 */
export function extractPaletteFromImageData(
  data: ImageData,
  count = 6,
): string[] | null {
  const pixels: Rgb[] = [];
  const { data: buf, width, height } = data;
  const step = Math.max(1, Math.floor(Math.min(width, height) / 64));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      const a = buf[i + 3];
      if (a < 200) continue;
      const c = { r: buf[i], g: buf[i + 1], b: buf[i + 2] };
      if (isNearNeutral(c)) continue;
      pixels.push(c);
    }
  }
  if (pixels.length < 8) return null;
  const depth = Math.ceil(Math.log2(Math.max(2, count)));
  const colors = medianCut(pixels, depth)
    .filter((c) => !isNearNeutral(c))
    .slice(0, count);
  if (colors.length === 0) return null;
  while (colors.length < count) {
    colors.push(colors[colors.length - 1]!);
  }
  return colors.map(rgbToHex);
}

export async function extractColorsFromUrls(
  urls: string[],
  themeHex: string,
  count = 6,
): Promise<string[]> {
  if (typeof document === "undefined") {
    return themeColorChips(themeHex, count);
  }
  const collected: string[] = [];
  for (const url of urls.slice(0, 4)) {
    try {
      const img = await loadImage(url);
      const canvas = document.createElement("canvas");
      const size = 96;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      ctx.drawImage(img, 0, 0, size, size);
      const palette = extractPaletteFromImageData(
        ctx.getImageData(0, 0, size, size),
        count,
      );
      if (palette) collected.push(...palette);
    } catch {
      /* cors / decode */
    }
  }
  if (collected.length === 0) return themeColorChips(themeHex, count);
  const unique: string[] = [];
  for (const c of collected) {
    if (!unique.includes(c)) unique.push(c);
    if (unique.length >= count) break;
  }
  while (unique.length < count) {
    unique.push(unique[unique.length - 1] ?? themeHex);
  }
  return unique.slice(0, count);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });
}
