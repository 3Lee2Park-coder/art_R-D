/** PNG 렌더 전 한글 글꼴 로드 (Pretendard Variable). */

export const SHARE_FONT_FAMILY = '"Pretendard Variable", Pretendard, sans-serif';
export const SHARE_FONT_URL = "/fonts/PretendardVariable.woff2";

let readyPromise: Promise<void> | null = null;

export function ensureShareFontsReady(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    try {
      if (document.fonts?.load) {
        await Promise.all([
          document.fonts.load(`400 48px ${SHARE_FONT_FAMILY}`),
          document.fonts.load(`600 48px ${SHARE_FONT_FAMILY}`),
          document.fonts.load(`700 64px ${SHARE_FONT_FAMILY}`),
        ]);
      }
      await document.fonts?.ready;
    } catch {
      /* canvas may still fall back */
    }
  })();
  return readyPromise;
}
