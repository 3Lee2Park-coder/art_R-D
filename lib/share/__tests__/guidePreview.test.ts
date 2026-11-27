import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { LEAFLET_LOCALES } from "@/lib/i18n/locale";
import { t, UI } from "@/lib/leaflet/i18n/messages";
import {
  GUIDE_PREVIEW_EXHIBITION_ID,
  GUIDE_PREVIEW_FRONT,
  GUIDE_PREVIEW_RECORD_PHOTOS,
  GUIDE_PREVIEW_STACK,
  guidePreviewCopy,
  guidePreviewFormatsReady,
  guidePreviewInput,
} from "@/lib/share/guidePreviewFixture";
import { shareQrUrl } from "@/lib/share/qr";
import { assertNoPii, shareCardTextLayers } from "@/lib/share/textLayers";

const FORBIDDEN = [
  "홍길동",
  "a@b.c",
  "010-",
  "lf-",
  "c-",
  "visit-",
  "plane.svg",
  "toulouse-lautrec",
];

describe("guide share preview fixture", () => {
  it("기본 앞면은 collage이고 세 형식이 갖춰져 있다", () => {
    const ready = guidePreviewFormatsReady();
    expect(ready.front).toBe("collage");
    expect(GUIDE_PREVIEW_FRONT).toBe("collage");
    expect(ready.stack).toEqual(["featured", "collage", "poster"]);
    expect(GUIDE_PREVIEW_STACK).toContain("collage");
    expect(ready.recordPhotos).toBeGreaterThanOrEqual(3);
    expect(ready.featured).toBe(true);
    expect(ready.poster).toBe(true);
    expect(ready.independentOfArtworks).toBe(true);
  });

  it("작품 목록과 무관한 샘플 자산이 정의되어 있다", () => {
    for (const url of GUIDE_PREVIEW_RECORD_PHOTOS) {
      expect(existsSync(join(process.cwd(), "public", url.slice(1)))).toBe(true);
    }
    expect(
      existsSync(join(process.cwd(), "public/images/share-preview/featured.png")),
    ).toBe(true);
    expect(
      existsSync(join(process.cwd(), "public/images/share-preview/poster.png")),
    ).toBe(true);
  });

  it("샘플 카피에 개인정보·내부 ID가 없다", () => {
    for (const locale of LEAFLET_LOCALES) {
      const copy = guidePreviewCopy(locale);
      const layers = shareCardTextLayers("poster", copy);
      expect(assertNoPii(layers, FORBIDDEN)).toBe(true);
      expect(layers.join(" ")).not.toMatch(/lf-|c-|visit-/);
    }
  });

  it("세 형식 입력이 record/featured/poster를 채운다", () => {
    for (const format of ["collage", "featured", "poster"] as const) {
      const input = guidePreviewInput(format, "ko", "https://example.com");
      expect(input.format).toBe(format);
      expect(input.recordPhotoUrls.length).toBeGreaterThanOrEqual(3);
      expect(input.featuredPhotoUrl).toBeTruthy();
      expect(input.posterUrl).toBeTruthy();
      expect(input.exhibitionId).toBe(GUIDE_PREVIEW_EXHIBITION_ID);
      expect(input.aspect).toBe("9:16");
    }
  });

  it("QR은 짧은 경로를 쓴다", () => {
    expect(shareQrUrl("https://example.com", GUIDE_PREVIEW_EXHIBITION_ID)).toBe(
      "https://example.com/e/ex-winter?from=share",
    );
  });
});

describe("guide copy dictionary", () => {
  it("guideTitle/Lead/Sample이 네 언어에 비어 있지 않다", () => {
    for (const locale of LEAFLET_LOCALES) {
      expect(t(locale, "guideTitle").trim().length).toBeGreaterThan(0);
      expect(t(locale, "guideLead").trim().length).toBeGreaterThan(0);
      expect(t(locale, "guideSample").trim().length).toBeGreaterThan(0);
      expect(t(locale, "guideHideWeek").trim().length).toBeGreaterThan(0);
      expect(t(locale, "guideStart").trim().length).toBeGreaterThan(0);
    }
    expect(UI.guideTitle.ko).toBe("오늘의 관람이 카드가 돼요");
    expect(UI.guideSample.ko).toBe("관람을 마치면 받을 수 있어요");
  });

  it("guide 페이지는 artworks.find 미리보기를 쓰지 않고 hub로 간다", () => {
    const src = readFileSync(
      join(process.cwd(), "app/exhibitions/[exhibitionId]/guide/page.tsx"),
      "utf8",
    );
    expect(src).not.toContain("artworks.find");
    expect(src).not.toContain("plane.svg");
    expect(src).toContain("GuideSharePreview");
    expect(src).toContain("`/exhibitions/${id}/hub${suffix}`");
    expect(src).toContain("hideGuideForWeek");
  });
});
