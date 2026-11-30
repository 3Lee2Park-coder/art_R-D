import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { COLOR_BY_NAME } from "@/lib/leaflet/colors";
import {
  themeColorNameForExhibition,
  writeExhibitionThemeColor,
} from "@/lib/leaflet/exhibitionTheme";
import type { ExhibitionPatch } from "@/lib/storage";
import { KEYS } from "@/lib/storage";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe("5o exhibition edit route + locks", () => {
  it("수정 화면과 목록 CTA가 있다", () => {
    const edit = read("app/studio/exhibitions/[exhibitionId]/edit/page.tsx");
    const list = read("app/studio/exhibitions/page.tsx");
    expect(list).toContain("/edit");
    expect(list).toMatch(/수정\s*<\/Link>/);
    expect(edit).toContain("전시 수정");
    expect(edit).toContain("patchExhibition");
    expect(edit).toContain("upsertArtwork");
    expect(edit).toContain("포스터 바꾸기");
    expect(edit).toContain("canSave");
    expect(edit).toContain('app.role === "gallery-contracted"');
  });

  it("수정 화면에서 구역·테마를 바꾸지 않는다", () => {
    const edit = read("app/studio/exhibitions/[exhibitionId]/edit/page.tsx");
    expect(edit).not.toContain("saveExhibitionZones");
    expect(edit).not.toContain("writeExhibitionThemeColor");
    expect(edit).not.toContain("ThemeColorPicker");
    expect(edit).not.toContain("구역 추가");
    expect(edit).toContain("구역");
    expect(edit).toMatch(/w\.zone|zoneNames/);
  });

  it("theme-color 페이지는 writeExhibitionThemeColor를 호출하지 않는다", () => {
    const src = read("app/studio/exhibitions/[exhibitionId]/theme-color/page.tsx");
    expect(src).not.toContain("writeExhibitionThemeColor");
    expect(src).not.toContain("ThemeColorPicker");
    expect(src).not.toContain("색상명 검색");
  });

  it("ExhibitionPatch에 posterUrl이 있다", () => {
    const sample: ExhibitionPatch = { posterUrl: "/images/posters/plain.svg" };
    expect(sample.posterUrl).toBe("/images/posters/plain.svg");
    const storageSrc = read("lib/storage.ts");
    expect(storageSrc).toContain('"posterUrl"');
  });
});

describe("5o goal labels", () => {
  it("마법사·인사이트 라벨이 같다", () => {
    const wizard = read("app/studio/exhibitions/new/page.tsx");
    const insights = read("app/studio/insights/[exhibitionId]/page.tsx");
    const analytics = read("lib/leaflet/analytics/insights.ts");
    for (const label of [
      "작품 기록 목표",
      "관심 작품 등록 목표",
      "작품 문의 목표",
    ]) {
      expect(wizard).toContain(label);
      expect(insights).toContain(label);
      expect(analytics).toContain(`label: "${label}"`);
    }
    expect(wizard).not.toContain(">기록 목표<");
    expect(wizard).not.toContain(">관심 목표<");
    expect(wizard).not.toContain(">문의 목표<");
    expect(analytics).not.toContain('label: "작품 기록"');
    expect(analytics).not.toContain('label: "관심 등록"');
    expect(analytics).not.toContain('label: "작품 문의"');
  });
});

describe("5o theme storage still writable for registration", () => {
  it("등록 시 첫 write는 가능하다", () => {
    const storage = memoryStorage();
    writeExhibitionThemeColor("ex-new-5o", COLOR_BY_NAME.Wheat, storage);
    expect(themeColorNameForExhibition("ex-new-5o", null, storage)).toBe("Wheat");
    expect(storage.getItem(KEYS.exhibitionThemeColor)).toContain("Wheat");
  });
});
