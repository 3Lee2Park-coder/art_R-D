"use client";

import { StackedSharePreview } from "@/components/leaflet/StackedSharePreview";
import type { LeafletLocale } from "@/lib/i18n/locale";

/** V-03 guide용 — 카드 겹침은 StackedSharePreview 공용. */
export function GuideSharePreview({ locale }: { locale: LeafletLocale }) {
  return (
    <div className="mt-3" data-guide-share-preview>
      <StackedSharePreview locale={locale} maxWidth="min(42vw, 168px)" />
    </div>
  );
}
