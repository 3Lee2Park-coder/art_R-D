/** 관람 리플릿 로케일 (스튜디오는 ko 고정) */

export const LEAFLET_LOCALES = ["ko", "en", "zh", "ja"] as const;
export type LeafletLocale = (typeof LEAFLET_LOCALES)[number];

export const LOCALE_BUTTON_LABELS: Record<LeafletLocale, string> = {
  ko: "한국어",
  en: "English",
  zh: "中文",
  ja: "日本語",
};

export const LOCALE_INBOX_TAGS: Partial<Record<LeafletLocale, string>> = {
  en: "EN",
  zh: "中",
  ja: "日",
};

export function isLeafletLocale(value: unknown): value is LeafletLocale {
  return (
    value === "ko" || value === "en" || value === "zh" || value === "ja"
  );
}

export function normalizeLeafletLocale(value: unknown): LeafletLocale {
  return isLeafletLocale(value) ? value : "ko";
}
