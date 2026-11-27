import { describe, expect, it } from "vitest";
import {
  defaultShareFormat,
  recordPhotoUrls,
  shareFormatAvailability,
} from "@/lib/share/formats";
import { pickCollagePhotos } from "@/lib/share/pickPhotos";
import { themeColorChips, isNearNeutral, hexToRgb } from "@/lib/share/extractColors";
import { assertNoPii, shareCardTextLayers } from "@/lib/share/textLayers";
import { shareQrUrl } from "@/lib/share/qr";

describe("share format selection", () => {
  it("myPhotoUrl 있으면 기본 대표 사진", () => {
    expect(
      defaultShareFormat({
        myPhotoUrl: "data:image/png;a",
        recordPhotoUrls: ["r1"],
      }),
    ).toBe("featured");
  });

  it("myPhotoUrl 없고 기록 사진 있으면 콜라주", () => {
    expect(
      defaultShareFormat({
        myPhotoUrl: null,
        recordPhotoUrls: ["r1"],
      }),
    ).toBe("collage");
  });

  it("둘 다 없으면 색과 포스터, 콜라주·대표 비활성", () => {
    const input = { myPhotoUrl: null, recordPhotoUrls: [] as string[] };
    expect(defaultShareFormat(input)).toBe("poster");
    const avail = shareFormatAvailability(input);
    expect(avail.collage).toBe(false);
    expect(avail.featured).toBe(false);
    expect(avail.poster).toBe(true);
  });

  it("기록 사진만 있으면 대표 사진·콜라주 활성", () => {
    const avail = shareFormatAvailability({
      myPhotoUrl: null,
      recordPhotoUrls: ["a"],
    });
    expect(avail.collage).toBe(true);
    expect(avail.featured).toBe(true);
  });
});

describe("record photos + collage pick", () => {
  it("recordPhotoUrls dedupes", () => {
    expect(
      recordPhotoUrls([
        { photoUrl: "a" },
        { photoUrl: "a" },
        { photoUrl: "b" },
        { photoUrl: null },
      ]),
    ).toEqual(["a", "b"]);
  });

  it("4장 이상이면 4장, myPhoto가 집합에 있으면 포함", () => {
    const urls = ["1", "2", "3", "4", "5"];
    const picked = pickCollagePhotos(urls, "3", 4);
    expect(picked).toHaveLength(4);
    expect(picked).toContain("3");
  });
});

describe("color fallback", () => {
  it("사진 없으면 themeColor 칩", () => {
    const chips = themeColorChips("#2C1E5E", 6);
    expect(chips).toHaveLength(6);
    expect(chips[0]).toMatch(/^#/);
  });

  it("near-neutral 판정", () => {
    expect(isNearNeutral(hexToRgb("#FFFFFF"))).toBe(true);
    expect(isNearNeutral(hexToRgb("#E02020"))).toBe(false);
  });
});

describe("text layers / pii", () => {
  it("형식 3에 색 라벨이 있고 이름·이메일이 없다", () => {
    const copy = {
      typeName: "경이 몰입가",
      oneLiner: "압도되는 작품 앞에서 한참을 멈춰 섰어요.",
      exhibitionTitle: "겨울의 결",
      galleryName: "한남 아틀리에",
      visitDateLabel: "2026.02.14",
      yourType: "당신의 관람 유형은?",
      colorsLabel: "내가 담은 전시의 색",
      wordmark: "RestArt",
    };
    const layers = shareCardTextLayers("poster", copy);
    expect(layers).toContain("내가 담은 전시의 색");
    expect(layers).toContain("경이 몰입가");
    expect(layers).toContain("RestArt");
    expect(assertNoPii(layers, ["홍길동", "a@b.c", "010-", "lf-", "c-"])).toBe(
      true,
    );
  });
});

describe("qr url", () => {
  it("짧은 경로를 쓴다", () => {
    expect(shareQrUrl("https://example.com", "ex-winter")).toBe(
      "https://example.com/e/ex-winter?from=share",
    );
  });
});
