import { describe, expect, it } from "vitest";
import { encodeQrMatrix } from "@/lib/share/qr";

describe("encodeQrMatrix", () => {
  it("URL을 모듈 행렬로 인코딩한다", () => {
    const m = encodeQrMatrix("https://example.com/e/ex-edge?from=share");
    expect(m.length).toBeGreaterThan(20);
    expect(m[0]!.length).toBe(m.length);
    // finder top-left dark corner
    expect(m[0]![0]).toBe(true);
  });
});
