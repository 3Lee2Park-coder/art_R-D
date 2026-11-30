import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

function read(rel: string) {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("5s audit fixes", () => {
  it("SharePreview는 미리보기·형식·액션이 분리되고 전환 시 이전 이미지를 비운다", () => {
    const src = read("components/leaflet/SharePreview.tsx");
    expect(src).toContain("data-share-preview");
    expect(src).toContain("data-share-format-tabs");
    expect(src).toContain("data-share-actions");
    expect(src).toContain("setPreviewUrl(null)");
    expect(src).toContain("maxHeight: \"min(52svh, 480px)\"");
  });

  it("CoverCard 날짜는 공유 아이콘 자리를 비운다", () => {
    const cover = read("components/leaflet/CoverCard.tsx");
    const cards = read("components/leaflet/LeafletCards.tsx");
    expect(cover).toContain("headerEndReserve");
    expect(cover).toContain("pr-[8.5rem]");
    expect(cover).toContain("pr-[3.25rem]");
    expect(cards).toContain("share-decorate");
    expect(cards).toContain('headerEndReserve=');
  });

  it("가이드 점은 버튼이고 첫 화면에 CTA가 남도록 미리보기를 줄인다", () => {
    const guide = read("app/exhibitions/[exhibitionId]/guide/page.tsx");
    const preview = read("components/leaflet/GuideSharePreview.tsx");
    expect(guide).toContain("guideStart");
    expect(guide).toContain("`/exhibitions/${id}/hub${suffix}`");
    expect(guide).toContain("minHeight: \"100svh\"");
    expect(preview).toContain('role="tab"');
    expect(preview).toContain("selectFront");
    expect(preview).toContain('maxWidth: "min(42vw, 168px)"');
    expect(preview).not.toMatch(/mt-4 flex items-center justify-center gap-2" aria-hidden>/);
  });

  it("theme-color는 고르기(검색·색판)가 없고 write를 호출하지 않는다", () => {
    const src = read("app/studio/exhibitions/[exhibitionId]/theme-color/page.tsx");
    expect(src).not.toContain("ThemeColorPicker");
    expect(src).not.toContain("writeExhibitionThemeColor");
    expect(src).toContain("선택");
    expect(src).toContain("theme.color.hex");
  });
});
