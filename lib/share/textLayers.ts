/** 렌더러가 넣는 텍스트 레이어 — 단위 테스트용 (개인정보 없음) */

import type { ShareCardCopy } from "@/lib/share/renderShareCard";
import type { ShareFormat } from "@/lib/share/formats";

export function shareCardTextLayers(
  format: ShareFormat,
  copy: ShareCardCopy,
): string[] {
  const layers = [
    copy.typeName,
    copy.oneLiner,
    copy.exhibitionTitle,
    copy.galleryName,
    copy.visitDateLabel,
    copy.yourType,
    copy.wordmark,
  ];
  if (format === "poster") layers.push(copy.colorsLabel);
  return layers;
}

export function assertNoPii(layers: string[], forbidden: string[]) {
  const joined = layers.join("\n");
  for (const f of forbidden) {
    if (f && joined.includes(f)) return false;
  }
  return true;
}
