import { describe, expect, it } from "vitest";
import { homeTypeSamples } from "@/lib/home/typeSamples";
import { oneLinerLabel } from "@/lib/leaflet/i18n/messages";
import { ONE_LINERS } from "@/lib/leaflet/typeTable";

describe("homeTypeSamples [5t]", () => {
  it("18개, 오늘의 산책자 없음, 중복 없음, 표 순서", () => {
    const samples = homeTypeSamples();
    expect(samples).toHaveLength(18);
    expect(samples).not.toContain("오늘의 산책자");
    expect(new Set(samples).size).toBe(18);
    expect(samples).toEqual([
      "밝은 몰입가",
      "설렘 탐험가",
      "행복 수집가",
      "감각 몰입가",
      "미감 탐험가",
      "컬러 수집가",
      "경이 몰입가",
      "호기심 탐험가",
      "영감 수집가",
      "여운 몰입가",
      "사유 탐험가",
      "감정 수집가",
      "강렬 몰입가",
      "경계 탐험가",
      "인상 수집가",
      "공감 몰입가",
      "이야기 탐험가",
      "마음 수집가",
    ]);
  });

  it("각 유형 oneLinerLabel(ko)이 ONE_LINERS와 같고 비어 있지 않음", () => {
    for (const name of homeTypeSamples()) {
      const line = oneLinerLabel("ko", name);
      expect(line).toBe(ONE_LINERS[name]);
      expect(line.length).toBeGreaterThan(0);
    }
  });
});
