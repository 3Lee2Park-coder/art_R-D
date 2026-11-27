/**
 * 공유 카드 Canvas 2D 렌더러 — 9:16 기본, 대표 사진 4:5 API.
 */

import { COLOR_BY_NAME } from "@/lib/leaflet/colors";
import { extractColorsFromUrls, themeColorChips } from "@/lib/share/extractColors";
import type { ShareFormat } from "@/lib/share/formats";
import { ensureShareFontsReady, SHARE_FONT_FAMILY } from "@/lib/share/fonts";
import {
  regionAverageLuminance,
  textColorForLuminance,
} from "@/lib/share/luminance";
import { pickCollagePhotos } from "@/lib/share/pickPhotos";
import { drawQrOnCanvas, shareQrUrl } from "@/lib/share/qr";

export const SHARE_W = 1080;
export const SHARE_H_9_16 = 1920;
export const SHARE_H_4_5 = 1350;
export const SAFE_TOP_9_16 = 250;
export const SAFE_BOTTOM_9_16 = 250;
export const SAFE_TOP_4_5 = 200;
export const SAFE_BOTTOM_4_5 = 200;

export type ShareCardCopy = {
  typeName: string;
  oneLiner: string;
  exhibitionTitle: string;
  galleryName: string;
  visitDateLabel: string; // 2026.02.14
  yourType: string;
  colorsLabel: string;
  wordmark: string;
};

export type ShareCardInput = {
  format: ShareFormat;
  copy: ShareCardCopy;
  myPhotoUrl?: string | null;
  recordPhotoUrls: string[];
  featuredPhotoUrl?: string | null;
  posterUrl?: string | null;
  themeColorName?: string | null;
  exhibitionId: string;
  origin: string;
  colorChips?: string[];
  /** 기본 9:16. featured만 4:5 가능 */
  aspect?: "9:16" | "4:5";
};

function themeHex(name?: string | null) {
  if (!name) return "#2C1E5E";
  return COLOR_BY_NAME[name]?.hex ?? "#2C1E5E";
}

function font(weight: number, size: number) {
  return `${weight} ${size}px ${SHARE_FONT_FAMILY}`;
}

async function loadImg(src: string): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const ir = img.width / img.height;
  const tr = dw / dh;
  let sw = img.width;
  let sh = img.height;
  let sx = 0;
  let sy = 0;
  if (ir > tr) {
    sw = img.height * tr;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / tr;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3,
) {
  const chars = [...text];
  const lines: string[] = [];
  let line = "";
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = ch;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return lines.length * lineHeight;
}

function drawTypeLine(
  ctx: CanvasRenderingContext2D,
  copy: ShareCardCopy,
  y: number,
  width: number,
  color: string,
) {
  const padX = 64;
  ctx.fillStyle = color;
  ctx.font = font(600, 36);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const label = `${copy.typeName}  ·  ${copy.oneLiner}`;
  // chip background for contrast
  const tw = Math.min(width - padX * 2, ctx.measureText(label).width + 36);
  const th = 56;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = color === "#1A1A1A" ? "#F7F4EE" : "#111111";
  roundRect(ctx, padX - 8, y - 8, tw, th, 16);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = color;
  ctx.font = font(600, 34);
  const clipped =
    ctx.measureText(label).width > width - padX * 2
      ? truncate(ctx, label, width - padX * 2)
      : label;
  ctx.fillText(clipped, padX + 10, y + 6);
}

function truncate(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + "…").width > max) s = s.slice(0, -1);
  return s + "…";
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFooterBlock(
  ctx: CanvasRenderingContext2D,
  copy: ShareCardCopy,
  qrUrl: string,
  opts: {
    yStart: number;
    width: number;
    height: number;
    textColor: string;
    showColorsLabel?: boolean;
    muted?: string;
  },
) {
  const { width, textColor } = opts;
  const muted = opts.muted ?? (textColor === "#1A1A1A" ? "#555555" : "#D8D2C8");
  let y = opts.yStart;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = textColor;
  ctx.font = font(700, 52);
  wrapText(ctx, copy.exhibitionTitle, 64, y, width - 280, 60, 2);
  y += 120;
  ctx.fillStyle = muted;
  ctx.font = font(500, 28);
  ctx.fillText(`${copy.galleryName}  ·  ${copy.visitDateLabel}`, 64, y);
  y += 56;
  ctx.fillStyle = muted;
  ctx.font = font(500, 26);
  ctx.fillText(copy.yourType, 64, y);
  y += 40;
  ctx.font = font(600, 22);
  ctx.fillStyle = muted;
  ctx.globalAlpha = 0.85;
  ctx.fillText(copy.wordmark, 64, y);
  ctx.globalAlpha = 1;

  const qrSize = 168;
  const qrX = width - 64 - qrSize;
  const qrY = Math.min(opts.height - SAFE_BOTTOM_9_16 - qrSize, opts.yStart + 20);
  drawQrOnCanvas(ctx, qrUrl, qrX, qrY, qrSize);
}

async function renderCollage(
  ctx: CanvasRenderingContext2D,
  input: ShareCardInput,
  w: number,
  h: number,
) {
  const cream = "#F3EEE4";
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, w, h);

  const photos = pickCollagePhotos(input.recordPhotoUrls, input.myPhotoUrl);
  const imgs = (await Promise.all(photos.map(loadImg))).filter(
    (i): i is HTMLImageElement => Boolean(i),
  );

  const captionTop = h - 520;
  // photo area
  const areaTop = SAFE_TOP_9_16 + 80;
  const areaBottom = captionTop - 40;
  const areaH = areaBottom - areaTop;
  const areaW = w - 120;

  const layouts: { x: number; y: number; ww: number; hh: number; rot: number }[] =
    imgs.length === 1
      ? [{ x: 140, y: areaTop + 40, ww: areaW - 80, hh: areaH - 80, rot: -2 }]
      : imgs.length === 2
        ? [
            { x: 90, y: areaTop + 60, ww: areaW * 0.58, hh: areaH * 0.72, rot: -4 },
            { x: 420, y: areaTop + 140, ww: areaW * 0.5, hh: areaH * 0.62, rot: 5 },
          ]
        : imgs.length === 3
          ? [
              { x: 80, y: areaTop + 40, ww: areaW * 0.62, hh: areaH * 0.78, rot: -3 },
              { x: 620, y: areaTop + 80, ww: areaW * 0.36, hh: areaH * 0.4, rot: 6 },
              { x: 580, y: areaTop + areaH * 0.48, ww: areaW * 0.4, hh: areaH * 0.42, rot: -5 },
            ]
          : [
              { x: 70, y: areaTop + 30, ww: areaW * 0.55, hh: areaH * 0.7, rot: -3 },
              { x: 560, y: areaTop + 50, ww: areaW * 0.38, hh: areaH * 0.38, rot: 4 },
              { x: 520, y: areaTop + areaH * 0.42, ww: areaW * 0.42, hh: areaH * 0.48, rot: -6 },
              { x: 120, y: areaTop + areaH * 0.55, ww: areaW * 0.34, hh: areaH * 0.38, rot: 3 },
            ];

  imgs.forEach((img, i) => {
    const L = layouts[i];
    if (!L) return;
    ctx.save();
    ctx.translate(L.x + L.ww / 2, L.y + L.hh / 2);
    ctx.rotate((L.rot * Math.PI) / 180);
    ctx.fillStyle = "#FFFFFF";
    ctx.shadowColor = "rgba(0,0,0,0.18)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillRect(-L.ww / 2 - 14, -L.hh / 2 - 14, L.ww + 28, L.hh + 40);
    ctx.shadowColor = "transparent";
    drawCover(ctx, img, -L.ww / 2, -L.hh / 2, L.ww, L.hh);
    ctx.restore();
  });

  // caption band
  ctx.fillStyle = cream;
  ctx.fillRect(0, captionTop, w, h - captionTop);

  const typeY = SAFE_TOP_9_16 + 8;
  const lum = regionAverageLuminance(ctx, 64, typeY, w - 128, 70);
  drawTypeLine(ctx, input.copy, typeY, w, textColorForLuminance(lum));

  drawFooterBlock(ctx, input.copy, shareQrUrl(input.origin, input.exhibitionId), {
    yStart: captionTop + 48,
    width: w,
    height: h,
    textColor: "#1A1A1A",
  });
}

async function renderFeatured(
  ctx: CanvasRenderingContext2D,
  input: ShareCardInput,
  w: number,
  h: number,
  safeTop: number,
  safeBottom: number,
) {
  const src =
    input.featuredPhotoUrl?.trim() ||
    input.myPhotoUrl?.trim() ||
    input.recordPhotoUrls[0] ||
    "";
  const img = await loadImg(src);
  ctx.fillStyle = "#111111";
  ctx.fillRect(0, 0, w, h);
  if (img) drawCover(ctx, img, 0, 0, w, h);

  const grad = ctx.createLinearGradient(0, h * 0.45, 0, h);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(0.45, "rgba(0,0,0,0.35)");
  grad.addColorStop(1, "rgba(0,0,0,0.78)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, h * 0.4, w, h * 0.6);

  const typeY = safeTop + 8;
  const lum = regionAverageLuminance(ctx, 64, typeY, w - 128, 70);
  drawTypeLine(ctx, input.copy, typeY, w, textColorForLuminance(lum));

  drawFooterBlock(ctx, input.copy, shareQrUrl(input.origin, input.exhibitionId), {
    yStart: h - safeBottom - 320,
    width: w,
    height: h,
    textColor: "#F7F4EE",
    muted: "#D8D2C8",
  });
}

async function renderPoster(
  ctx: CanvasRenderingContext2D,
  input: ShareCardInput,
  w: number,
  h: number,
) {
  const hex = themeHex(input.themeColorName);
  ctx.fillStyle = "#F7F4EE";
  ctx.fillRect(0, 0, w, h);

  let y = SAFE_TOP_9_16 + 8;
  drawTypeLine(ctx, input.copy, y, w, "#1A1A1A");
  y += 80;

  ctx.fillStyle = "#555555";
  ctx.font = font(500, 26);
  ctx.textAlign = "left";
  ctx.fillText(input.copy.colorsLabel, 64, y);
  y += 48;

  const chips =
    input.colorChips?.length
      ? input.colorChips
      : await extractColorsFromUrls(
          [
            ...(input.myPhotoUrl ? [input.myPhotoUrl] : []),
            ...input.recordPhotoUrls,
          ],
          hex,
          6,
        );

  const chipW = 96;
  const chipH = 56;
  const gap = 16;
  chips.slice(0, 6).forEach((c, i) => {
    ctx.fillStyle = c;
    roundRect(ctx, 64 + i * (chipW + gap), y, chipW, chipH, 10);
    ctx.fill();
  });
  y += chipH + 48;

  const posterBoxW = 560;
  const posterBoxH = 780;
  const posterX = (w - posterBoxW) / 2;
  const posterImg = input.posterUrl ? await loadImg(input.posterUrl) : null;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 18;
  if (posterImg) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(posterX - 12, y - 12, posterBoxW + 24, posterBoxH + 24);
    ctx.shadowColor = "transparent";
    drawCover(ctx, posterImg, posterX, y, posterBoxW, posterBoxH);
  } else {
    ctx.fillStyle = hex;
    ctx.fillRect(posterX, y, posterBoxW, posterBoxH);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#F7F4EE";
    ctx.font = font(700, 44);
    ctx.textAlign = "center";
    wrapText(
      ctx,
      input.copy.exhibitionTitle,
      posterX + posterBoxW / 2,
      y + posterBoxH / 2 - 40,
      posterBoxW - 80,
      52,
      3,
    );
    ctx.textAlign = "left";
  }
  ctx.restore();

  drawFooterBlock(ctx, input.copy, shareQrUrl(input.origin, input.exhibitionId), {
    yStart: y + posterBoxH + 48,
    width: w,
    height: h,
    textColor: "#1A1A1A",
  });
}

export async function renderShareCardCanvas(
  input: ShareCardInput,
): Promise<HTMLCanvasElement> {
  await ensureShareFontsReady();
  const aspect = input.aspect ?? "9:16";
  const w = SHARE_W;
  const h =
    aspect === "4:5" && input.format === "featured" ? SHARE_H_4_5 : SHARE_H_9_16;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  if (input.format === "collage") {
    await renderCollage(ctx, input, w, h);
  } else if (input.format === "featured") {
    await renderFeatured(
      ctx,
      input,
      w,
      h,
      aspect === "4:5" ? SAFE_TOP_4_5 : SAFE_TOP_9_16,
      aspect === "4:5" ? SAFE_BOTTOM_4_5 : SAFE_BOTTOM_9_16,
    );
  } else {
    await renderPoster(ctx, input, w, h);
  }
  return canvas;
}

/** 4:5 대표 사진 전용 API — UI 토글 없이도 호출 가능 */
export async function renderFeaturedCard4x5(
  input: Omit<ShareCardInput, "format" | "aspect">,
): Promise<HTMLCanvasElement> {
  return renderShareCardCanvas({
    ...input,
    format: "featured",
    aspect: "4:5",
  });
}

export function shareFilename(exhibitionTitle: string) {
  const slug =
    exhibitionTitle
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9가-힣\-]/gi, "")
      .slice(0, 40) || "show";
  return `restart-${slug}-share.png`;
}

export function themeChipsOrFallback(
  chips: string[] | null | undefined,
  themeColorName?: string | null,
) {
  if (chips?.length) return chips;
  return themeColorChips(themeHex(themeColorName), 6);
}

export { themeHex, themeColorChips };
