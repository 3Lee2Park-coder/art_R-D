import { describe, expect, it } from "vitest";
import { exhibitionStatus, wantedAction } from "@/lib/home/status";
import type { Role } from "@/lib/types";

describe("exhibitionStatus [5t]", () => {
  it("리플릿 있음 + 저장됨 → visited", () => {
    expect(
      exhibitionStatus(
        "ex-a",
        ["ex-a"],
        [{ exhibitionId: "ex-a" }],
      ),
    ).toBe("visited");
  });

  it("저장만 → wanted", () => {
    expect(exhibitionStatus("ex-a", ["ex-a"], [])).toBe("wanted");
  });

  it("둘 다 없음 → none", () => {
    expect(exhibitionStatus("ex-a", [], [])).toBe("none");
  });

  it("다른 전시 리플릿은 영향 없음", () => {
    expect(
      exhibitionStatus("ex-a", [], [{ exhibitionId: "ex-b" }]),
    ).toBe("none");
  });

  it("exhibitionId: null 리플릿 무시", () => {
    expect(
      exhibitionStatus("ex-a", ["ex-a"], [{ exhibitionId: null }]),
    ).toBe("wanted");
  });
});

describe("wantedAction [5t]", () => {
  it("visitor-guest → login", () => {
    expect(wantedAction("visitor-guest")).toBe("login");
  });

  it("visitor-member → toggle", () => {
    expect(wantedAction("visitor-member")).toBe("toggle");
  });

  it.each([
    "gallery-contracted",
    "gallery-uncontracted",
    "gallery-ended",
    "operator",
  ] as Role[])("%s → toggle", (role) => {
    expect(wantedAction(role)).toBe("toggle");
  });
});
