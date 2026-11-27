/**
 * V-03 guide 공유 카드 미리보기용 고정 샘플 [5r].
 * 현재 전시 artwork / 제3자 포스터를 쓰지 않는다.
 */

import type { LeafletLocale } from "@/lib/i18n/locale";
import { oneLinerLabel, t, typeNameLabel } from "@/lib/leaflet/i18n/messages";
import type { ShareFormat } from "@/lib/share/formats";
import type { ShareCardCopy, ShareCardInput } from "@/lib/share/renderShareCard";

export const GUIDE_PREVIEW_EXHIBITION_ID = "ex-winter";
export const GUIDE_PREVIEW_THEME_COLOR = "Persian Indigo";

export const GUIDE_PREVIEW_ASSET_DIR = "/images/share-preview";

export const GUIDE_PREVIEW_RECORD_PHOTOS = [
  `${GUIDE_PREVIEW_ASSET_DIR}/photo-1.png`,
  `${GUIDE_PREVIEW_ASSET_DIR}/photo-2.png`,
  `${GUIDE_PREVIEW_ASSET_DIR}/photo-3.png`,
  `${GUIDE_PREVIEW_ASSET_DIR}/photo-4.png`,
] as const;

export const GUIDE_PREVIEW_FEATURED_PHOTO = `${GUIDE_PREVIEW_ASSET_DIR}/featured.png`;
export const GUIDE_PREVIEW_POSTER = `${GUIDE_PREVIEW_ASSET_DIR}/poster.png`;

/** 앞면 기본: 콜라주. 엿봄: 대표 사진 · 색과 포스터 */
export const GUIDE_PREVIEW_STACK: ShareFormat[] = [
  "featured",
  "collage",
  "poster",
];

export const GUIDE_PREVIEW_FRONT: ShareFormat = "collage";

const SAMPLE_TYPE = "경이 몰입가";

export function guidePreviewCopy(locale: LeafletLocale): ShareCardCopy {
  return {
    typeName: typeNameLabel(locale, SAMPLE_TYPE),
    oneLiner: oneLinerLabel(locale, SAMPLE_TYPE),
    exhibitionTitle: "겨울의 결",
    galleryName: "한남 아틀리에",
    visitDateLabel: "2026.02.14",
    yourType: t(locale, "yourViewingType"),
    colorsLabel: t(locale, "colorsIGathered"),
    wordmark: "RestArt",
  };
}

export function guidePreviewInput(
  format: ShareFormat,
  locale: LeafletLocale,
  origin: string,
): ShareCardInput {
  return {
    format,
    copy: guidePreviewCopy(locale),
    recordPhotoUrls: [...GUIDE_PREVIEW_RECORD_PHOTOS],
    myPhotoUrl: GUIDE_PREVIEW_FEATURED_PHOTO,
    featuredPhotoUrl: GUIDE_PREVIEW_FEATURED_PHOTO,
    posterUrl: GUIDE_PREVIEW_POSTER,
    themeColorName: GUIDE_PREVIEW_THEME_COLOR,
    exhibitionId: GUIDE_PREVIEW_EXHIBITION_ID,
    origin,
    aspect: "9:16",
  };
}

/** 테스트용 — 세 형식 입력이 갖춰져 있는지 */
export function guidePreviewFormatsReady() {
  return {
    front: GUIDE_PREVIEW_FRONT,
    stack: [...GUIDE_PREVIEW_STACK],
    recordPhotos: GUIDE_PREVIEW_RECORD_PHOTOS.length,
    featured: Boolean(GUIDE_PREVIEW_FEATURED_PHOTO),
    poster: Boolean(GUIDE_PREVIEW_POSTER),
    independentOfArtworks: true,
  };
}
