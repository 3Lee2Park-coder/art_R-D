/**
 * 콘텐츠 본문 번역 출입구.
 * 고유명사(제목·작가·전시명)는 호출하지 않는다. UI 문구는 lib/leaflet/i18n 사전을 쓴다.
 */

import type { LeafletLocale } from "@/lib/i18n/locale";

export type TranslateOptions = {
  sourceLocale?: LeafletLocale;
};

type TranslateFn = (
  text: string,
  targetLocale: LeafletLocale,
  options?: TranslateOptions,
) => Promise<string>;

/** 원문(ko) → 대상 언어 예시. 없으면 원문 반환. */
const MOCK_TABLE: Record<string, Partial<Record<Exclude<LeafletLocale, "ko">, string>>> = {
  "색면이 맞닿는 자리에서 시작한 전시.": {
    en: "An exhibition that began where color fields meet.",
    zh: "从色面相接之处开始的展览。",
    ja: "色面が接する場所から始まった展示。",
  },
  "맞닿은 색면이 서로 밀고 당기는 자리.": {
    en: "Where abutting color fields push and pull.",
    zh: "相接的色面彼此推拉的地方。",
    ja: "接した色面が押し引きする場所。",
  },
  "남색을 여러 번 얹어 깊이를 만들었습니다.": {
    en: "Layers of navy build depth.",
    zh: "层层叠上深蓝，做出深度。",
    ja: "紺を幾重にも重ねて深みを作りました。",
  },
  "접힌 종이 위로 얇은 안료가 남아 있습니다.": {
    en: "A thin film of pigment remains on folded paper.",
    zh: "折叠的纸上留着薄薄的颜料。",
    ja: "折った紙の上に薄い顔料が残っています。",
  },
  "흰 면 한가운데를 비워 두었습니다.": {
    en: "The center of the white plane was left empty.",
    zh: "白面中央留空。",
    ja: "白い面の真ん中を空けておきました。",
  },
};

const memoryCache = new Map<string, string>();
let mockHits = 0;

function cacheKey(
  text: string,
  target: LeafletLocale,
  source: LeafletLocale,
) {
  return `${source}|${target}|${text}`;
}

export function resetTranslateCacheForTests() {
  memoryCache.clear();
  mockHits = 0;
}

export function mockTranslateHitCountForTests() {
  return mockHits;
}

function readSessionCache(key: string): string | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    return sessionStorage.getItem(`restart.tr.${key}`);
  } catch {
    return null;
  }
}

function writeSessionCache(key: string, value: string) {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(`restart.tr.${key}`, value);
  } catch {
    /* ignore quota */
  }
}

export async function mockTranslate(
  text: string,
  targetLocale: LeafletLocale,
  options?: TranslateOptions,
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;
  const source = options?.sourceLocale ?? "ko";
  if (targetLocale === source || targetLocale === "ko") return text;
  mockHits += 1;
  return MOCK_TABLE[trimmed]?.[targetLocale] ?? text;
}

async function googleTranslateViaApi(
  text: string,
  targetLocale: LeafletLocale,
  sourceLocale: LeafletLocale,
): Promise<string | null> {
  if (typeof fetch === "undefined") return null;
  try {
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, targetLocale, sourceLocale }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    return typeof data.text === "string" ? data.text : null;
  } catch {
    return null;
  }
}

let provider: TranslateFn | null = null;

/** 테스트·확장용. null이면 mock(+선택 API). */
export function setTranslateProvider(fn: TranslateFn | null) {
  provider = fn;
}

export async function translate(
  text: string,
  targetLocale: LeafletLocale,
  options?: TranslateOptions,
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;
  const source = options?.sourceLocale ?? "ko";
  if (targetLocale === "ko" || targetLocale === source) return text;

  const key = cacheKey(trimmed, targetLocale, source);
  const mem = memoryCache.get(key);
  if (mem != null) return mem;
  const sess = readSessionCache(key);
  if (sess != null) {
    memoryCache.set(key, sess);
    return sess;
  }

  let out: string;
  if (provider) {
    out = await provider(trimmed, targetLocale, { sourceLocale: source });
  } else if (typeof window !== "undefined") {
    const fromApi = await googleTranslateViaApi(trimmed, targetLocale, source);
    out = fromApi ?? (await mockTranslate(trimmed, targetLocale, { sourceLocale: source }));
  } else {
    out = await mockTranslate(trimmed, targetLocale, { sourceLocale: source });
  }

  memoryCache.set(key, out);
  writeSessionCache(key, out);
  return out;
}
