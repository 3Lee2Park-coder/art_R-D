"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { LeafletLocale } from "@/lib/i18n/locale";
import { normalizeLeafletLocale } from "@/lib/i18n/locale";

const Ctx = createContext<LeafletLocale>("ko");

export function LeafletLocaleProvider({
  locale,
  children,
}: {
  locale?: LeafletLocale | string | null;
  children: ReactNode;
}) {
  const value = useMemo(() => normalizeLeafletLocale(locale), [locale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLeafletLocale() {
  return useContext(Ctx);
}
