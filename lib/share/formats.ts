/** 공유 카드 3형식 선택·활성 규칙 [5q] */

export const SHARE_FORMATS = ["collage", "featured", "poster"] as const;
export type ShareFormat = (typeof SHARE_FORMATS)[number];

export type ShareFormatAvailability = Record<ShareFormat, boolean>;

export function recordPhotoUrls(
  records: { photoUrl?: string | null }[] | undefined | null,
): string[] {
  if (!records?.length) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const r of records) {
    const url = r.photoUrl?.trim();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
}

export function shareFormatAvailability(input: {
  myPhotoUrl?: string | null;
  recordPhotoUrls: string[];
}): ShareFormatAvailability {
  const records = input.recordPhotoUrls.filter(Boolean);
  const hasMy = Boolean(input.myPhotoUrl?.trim());
  return {
    collage: records.length > 0,
    featured: hasMy || records.length > 0,
    poster: true,
  };
}

/** 미리보기 기본 형식 */
export function defaultShareFormat(input: {
  myPhotoUrl?: string | null;
  recordPhotoUrls: string[];
}): ShareFormat {
  const avail = shareFormatAvailability(input);
  if (input.myPhotoUrl?.trim() && avail.featured) return "featured";
  if (avail.collage) return "collage";
  return "poster";
}

export const SHARE_FORMAT_LABEL_KEYS = {
  collage: "shareFormatCollage",
  featured: "shareFormatFeatured",
  poster: "shareFormatPoster",
} as const;
