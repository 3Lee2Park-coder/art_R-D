"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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
  const sample = app.artworks.find((item) => item.exhibitionId === id);

  useEffect(() => {
    setLocale(readSessionLocale());
  }, []);

  return (
    <div className="mx-auto w-full leaflet-col py-8 pb-24">
      <h1 className="display">{t(locale, "guideTitle")}</h1>
      <p className="mt-4 text-mute-on-dark">{t(locale, "guideLead")}</p>
      {sample ? (
        <figure className="mt-8">
          <img
            src={sample.imageUrl}
            alt={t(locale, "guideSample")}
            className="aspect-[4/5] w-full bg-canvas-dark-deep object-contain"
          />
          <figcaption className="mt-2 text-[14px] text-mute-on-dark">
            {t(locale, "guideSample")}
          </figcaption>
        </figure>
      ) : null}
      <label className="mt-8 flex min-h-12 items-center gap-3">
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
        className="btn btn-accent mt-6 w-full"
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
