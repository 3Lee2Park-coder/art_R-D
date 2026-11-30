"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GuideSharePreview } from "@/components/leaflet/GuideSharePreview";
import { useScenario } from "@/components/leaflet/useScenario";
import { useApp } from "@/components/providers";
import { useTitle } from "@/components/ui";
import { useVisitGate } from "@/components/visit-gate";
import { oneParam } from "@/lib/format";
import { readSessionLocale } from "@/lib/i18n/leafletLocale";
import type { LeafletLocale } from "@/lib/i18n/locale";
import { t } from "@/lib/leaflet/i18n/messages";

export default function GuidePage() {
  const id = oneParam(useParams<{ exhibitionId: string }>().exhibitionId);
  const search = useSearchParams();
  const qs = search.toString();
  const suffix = qs ? `?${qs}` : "?from=qr";
  const router = useRouter();
  const app = useApp();
  const [hide, setHide] = useState(false);
  const [locale, setLocale] = useState<LeafletLocale>("ko");
  useVisitGate(id);
  useScenario();
  useTitle(t(locale, "guideTitle"));

  useEffect(() => {
    setLocale(readSessionLocale());
  }, []);

  return (
    <div
      className="mx-auto flex w-full leaflet-col flex-col"
      style={{
        minHeight: "100svh",
        paddingTop: "max(1rem, env(safe-area-inset-top))",
        paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
      }}
    >
      <h1 className="display shrink-0">{t(locale, "guideTitle")}</h1>
      <p className="mt-2 shrink-0 text-[14px] text-mute-on-dark">
        {t(locale, "guideLead")}
      </p>
      <div className="min-h-0 flex-1">
        <GuideSharePreview locale={locale} />
        <p className="mt-2 text-center text-[13px] text-mute-on-dark">
          {t(locale, "guideSample")}
        </p>
      </div>
      <label className="mt-3 flex min-h-11 shrink-0 items-center gap-3">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={hide}
          onChange={(event) => setHide(event.target.checked)}
        />
        <span>{t(locale, "guideHideWeek")}</span>
      </label>
      <button
        type="button"
        className="btn btn-accent mt-2 w-full shrink-0"
        onClick={() => {
          if (hide) app.hideGuideForWeek();
          router.push(`/exhibitions/${id}/hub${suffix}`);
        }}
      >
        {t(locale, "guideStart")}
      </button>
    </div>
  );
}
