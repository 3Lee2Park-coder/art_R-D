"use client";

import { useEffect, useState } from "react";
import type { LeafletLocale } from "@/lib/i18n/locale";
import { translate } from "@/lib/i18n/translator";

/** 번역 전·실패 시 원문. 「번역 중」 문구 없음. */
export function useTranslatedText(
  text: string | null | undefined,
  locale: LeafletLocale,
) {
  const source = text ?? "";
  const [value, setValue] = useState(source);

  useEffect(() => {
    setValue(source);
    if (!source.trim() || locale === "ko") return;
    let cancelled = false;
    void translate(source, locale).then((next) => {
      if (!cancelled) setValue(next);
    });
    return () => {
      cancelled = true;
    };
  }, [source, locale]);

  return value;
}
