"use client";

import { useLeafletLocale } from "@/components/leaflet/LeafletLocaleContext";
import type { LeafletResult } from "@/lib/leaflet/buildLeafletResult";
import { formatDate } from "@/lib/format";
import { oneLinerLabel, t, typeNameLabel } from "@/lib/leaflet/i18n/messages";
import type { LeafletTheme } from "@/components/leaflet/theme";

export function CoverCard({
  result,
  theme,
  visitDate,
  exhibitionTitle,
  galleryLine,
  artistLine,
  imageUrl,
  /**
   * 우측 상단 공유(·꾸미기) 자리 확보.
   * share: 아이콘만 / share-decorate: 아이콘+꾸미기
   */
  headerEndReserve = "none" as "none" | "share" | "share-decorate",
}: {
  result: LeafletResult;
  theme: LeafletTheme;
  visitDate: string;
  exhibitionTitle: string;
  galleryLine: string;
  artistLine: string;
  imageUrl: string | null;
  headerEndReserve?: "none" | "share" | "share-decorate";
}) {
  const locale = useLeafletLocale();
  const datePadClass =
    headerEndReserve === "share-decorate"
      ? "pr-[8.5rem]"
      : headerEndReserve === "share"
        ? "pr-[3.25rem]"
        : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <div
        data-cover-header
        className="flex min-h-11 shrink-0 items-center justify-between gap-3"
      >
        <span
          className="font-semibold tracking-tight"
          style={{ color: theme.text, fontSize: "clamp(0.8125rem, 2svh, 0.9375rem)" }}
        >
          RestArt
        </span>
        <span
          data-cover-date
          className={datePadClass}
          style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.8svh, 0.8125rem)" }}
        >
          {formatDate(visitDate)}
        </span>
      </div>

      <div
        className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden"
        style={{
          border: `1px solid ${theme.border}`,
          background: `${theme.text}10`,
        }}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" className="max-h-full max-w-full object-contain" />
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col gap-2">
        <h1
          className="m-0 font-bold leading-[1.15] tracking-[-0.01em]"
          style={{ color: theme.text, fontSize: "clamp(1.25rem, 3.6svh, 1.75rem)" }}
        >
          {typeNameLabel(locale, result.typeName)}
        </h1>
        <p
          className="m-0 leading-snug"
          style={{ color: theme.text, fontSize: "clamp(0.8125rem, 2svh, 0.875rem)" }}
        >
          {oneLinerLabel(locale, result.typeName)}
        </p>
        <hr className="m-0 border-0 border-t" style={{ borderColor: theme.border }} />
        <div className="flex flex-col gap-1">
          <p
            className="m-0 font-medium"
            style={{ color: theme.text, fontSize: "clamp(0.8125rem, 2svh, 0.875rem)" }}
          >
            {exhibitionTitle}
          </p>
          {galleryLine ? (
            <p
              className="m-0"
              style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.8svh, 0.8125rem)" }}
            >
              {galleryLine}
            </p>
          ) : null}
          <p
            className="m-0"
            style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.8svh, 0.8125rem)" }}
          >
            {t(locale, "coverStats", {
              n: result.stats.records,
              m: result.stats.minutes,
            })}
          </p>
          {artistLine ? (
            <p
              className="m-0"
              style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.8svh, 0.8125rem)" }}
            >
              {artistLine}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
