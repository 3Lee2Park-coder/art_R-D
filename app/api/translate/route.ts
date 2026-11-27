import { NextResponse } from "next/server";
import { isLeafletLocale } from "@/lib/i18n/locale";
import { mockTranslate } from "@/lib/i18n/translator";

/**
 * 선택 공급자. GOOGLE_TRANSLATE_API_KEY가 있을 때만 구글 API.
 * 없으면 목 번역으로 폴백. 클라이언트에 키를 노출하지 않는다.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      text?: string;
      targetLocale?: string;
      sourceLocale?: string;
    };
    const text = typeof body.text === "string" ? body.text : "";
    const target = isLeafletLocale(body.targetLocale) ? body.targetLocale : "en";
    const source = isLeafletLocale(body.sourceLocale) ? body.sourceLocale : "ko";
    if (!text.trim()) {
      return NextResponse.json({ text });
    }

    const key = process.env.GOOGLE_TRANSLATE_API_KEY;
    if (!key) {
      const mocked = await mockTranslate(text, target, { sourceLocale: source });
      return NextResponse.json({ text: mocked });
    }

    const url = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: text,
        source,
        target,
        format: "text",
      }),
    });
    if (!res.ok) {
      const mocked = await mockTranslate(text, target, { sourceLocale: source });
      return NextResponse.json({ text: mocked });
    }
    const data = (await res.json()) as {
      data?: { translations?: { translatedText?: string }[] };
    };
    const translated =
      data.data?.translations?.[0]?.translatedText ??
      (await mockTranslate(text, target, { sourceLocale: source }));
    return NextResponse.json({ text: translated });
  } catch {
    return NextResponse.json({ text: "" }, { status: 200 });
  }
}
