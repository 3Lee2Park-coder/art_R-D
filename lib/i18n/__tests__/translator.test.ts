import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  mockTranslateHitCountForTests,
  resetTranslateCacheForTests,
  setTranslateProvider,
  translate,
} from "@/lib/i18n/translator";

beforeEach(() => {
  resetTranslateCacheForTests();
  setTranslateProvider(null);
});

afterEach(() => {
  setTranslateProvider(null);
  resetTranslateCacheForTests();
});

describe("translate adapter", () => {
  it("목 사전 문장은 대상 언어로, 없으면 원문이며 에러를 던지지 않는다", async () => {
    await expect(
      translate("남색을 여러 번 얹어 깊이를 만들었습니다.", "en"),
    ).resolves.toBe("Layers of navy build depth.");
    await expect(translate("없는 문장입니다.", "en")).resolves.toBe(
      "없는 문장입니다.",
    );
    await expect(translate("남색을 여러 번 얹어 깊이를 만들었습니다.", "ko")).resolves.toBe(
      "남색을 여러 번 얹어 깊이를 만들었습니다.",
    );
  });

  it("같은 (text, target, source)는 캐시되어 목 공급자를 다시 호출하지 않는다", async () => {
    const text = "접힌 종이 위로 얇은 안료가 남아 있습니다.";
    const first = await translate(text, "en");
    const hitsAfterFirst = mockTranslateHitCountForTests();
    const second = await translate(text, "en");
    expect(second).toBe(first);
    expect(mockTranslateHitCountForTests()).toBe(hitsAfterFirst);
  });

  it("커스텀 공급자를 쓸 수 있다", async () => {
    setTranslateProvider(async () => "CUSTOM");
    await expect(translate("hello", "ja")).resolves.toBe("CUSTOM");
  });
});
