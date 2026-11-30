import { describe, expect, it } from "vitest";
import { canViewArtworkPrice } from "@/lib/priceVisibility";
import type { Role } from "@/lib/types";

describe("canViewArtworkPrice [5s]", () => {
  it("비로그인·guest는 숨김", () => {
    expect(canViewArtworkPrice(undefined)).toBe(false);
    expect(canViewArtworkPrice(null)).toBe(false);
    expect(canViewArtworkPrice("visitor-guest")).toBe(false);
  });

  it("회원·갤러리·운영자는 표시", () => {
    const show: Role[] = [
      "visitor-member",
      "gallery-contracted",
      "gallery-uncontracted",
      "gallery-ended",
      "operator",
    ];
    for (const role of show) {
      expect(canViewArtworkPrice(role)).toBe(true);
    }
  });
});
