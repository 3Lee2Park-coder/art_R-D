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

export default function ConsentPage() {
  const id = oneParam(useParams<{ exhibitionId: string }>().exhibitionId);
  const search = useSearchParams();
  const qs = search.toString();
  const suffix = qs ? `?${qs}` : "?from=qr";
  const router = useRouter();
  const app = useApp();
  const [locale, setLocale] = useState<LeafletLocale>("ko");
  useVisitGate(id);
  useScenario();
  useTitle(t(locale, "consentTitle"));

  useEffect(() => {
    setLocale(readSessionLocale());
  }, []);

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-[480px] items-center px-4 py-10">
      <section className="w-full rounded-2xl bg-surface-dark p-6">
        <h1 className="text-[28px] font-semibold">{t(locale, "consentTitle")}</h1>
        <p className="mt-4 text-mute-on-dark">{t(locale, "consentLead")}</p>
        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => {
              app.ensureVisit(id);
              app.grantVisitConsent();
              if (app.role === "visitor-member") app.grantConsent();
              router.push(
                app.guideHidden
                  ? `/exhibitions/${id}/hub${suffix}`
                  : `/exhibitions/${id}/guide${suffix}`,
              );
            }}
          >
            {t(locale, "agree")}
          </button>
          <button
            type="button"
            className="btn btn-secondary-dark"
            onClick={() => {
              app.clearCapture();
              router.push(`/exhibitions/${id}`);
            }}
          >
            {t(locale, "decline")}
          </button>
        </div>
      </section>
    </div>
  );
}
