"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArtworkPeekSheet } from "@/components/leaflet/ArtworkPeekSheet";
import { InquirySheet } from "@/components/leaflet/InquirySheet";
import { useLeafletLocale } from "@/components/leaflet/LeafletLocaleContext";
import { NewsSubscribeSheet } from "@/components/leaflet/NewsSubscribeSheet";
import { leafletPillStyle, type LeafletTheme } from "@/components/leaflet/theme";
import { useApp } from "@/components/providers";
import { MockRegion } from "@/components/ui";
import { mockDbWork } from "@/lib/leaflet/demoLeaflets";
import type { LeafletResult } from "@/lib/leaflet/buildLeafletResult";
import { COLOR_BY_NAME } from "@/lib/leaflet/colors";
import { EMOTION_BY_ID, type EmotionId } from "@/lib/leaflet/emotions";
import { emotionLabel, t } from "@/lib/leaflet/i18n/messages";
import { formatPeriod } from "@/lib/format";
import {
  hasNewsSubscribe,
  recordInquiryOpen,
} from "@/lib/leaflet/inquiry";
import { interestIdsFromWorks } from "@/lib/leaflet/interest";
import type { Exhibition, Gallery } from "@/lib/types";

export function NextCard({
  result,
  theme,
  leafletId,
  exhibitionId,
  nextExhibition,
  nextGallery,
  archived,
  onSave,
  readOnly = false,
  artworkTitles = {},
}: {
  result: LeafletResult;
  theme: LeafletTheme;
  leafletId: string;
  exhibitionId: string;
  nextExhibition?: Exhibition;
  nextGallery?: Gallery;
  archived: boolean;
  onSave: () => void;
  readOnly?: boolean;
  artworkTitles?: Record<string, string>;
}) {
  const app = useApp();
  const locale = useLeafletLocale();
  const [tick, setTick] = useState(0);
  const [newsOpen, setNewsOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [peekInquiryId, setPeekInquiryId] = useState<string | null>(null);
  const [peekId, setPeekId] = useState<string | null>(null);

  const interestIds = useMemo(
    () => interestIdsFromWorks(app.interestWorks, leafletId),
    [app.interestWorks, leafletId],
  );

  const newsOn = useMemo(() => {
    void tick;
    return nextExhibition
      ? hasNewsSubscribe(leafletId, nextExhibition.id)
      : false;
  }, [tick, leafletId, nextExhibition]);

  const recs = useMemo(() => {
    return result.dbRecommendationIds
      .slice(0, 2)
      .map((id) => {
        const work = mockDbWork(id);
        if (!work) return null;
        const matched = work.imageUrl
          ? app.artworks.find((a) => a.imageUrl === work.imageUrl)
          : undefined;
        return {
          ...work,
          detailId: matched?.id ?? work.id,
          description: matched?.description ?? null,
        };
      })
      .filter((w): w is NonNullable<typeof w> => Boolean(w));
  }, [result.dbRecommendationIds, app.artworks]);

  const peekWork = peekId ? recs.find((w) => w.id === peekId) : null;

  const titles = useMemo(() => {
    const map = { ...artworkTitles };
    for (const id of interestIds) {
      if (!map[id]) map[id] = id;
    }
    if (peekWork) map[peekWork.detailId] = peekWork.title;
    return map;
  }, [artworkTitles, interestIds, peekWork]);

  function openInterestInquiry() {
    recordInquiryOpen({
      leafletId,
      exhibitionId,
      role: app.role,
    });
    setInquiryOpen(true);
  }

  function openPeekInquiry() {
    if (!peekWork) return;
    const artworkId = peekWork.detailId;
    recordInquiryOpen({
      leafletId,
      exhibitionId,
      artworkId,
      role: app.role,
    });
    setPeekId(null);
    setPeekInquiryId(artworkId);
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <h2
        className="m-0 shrink-0 font-semibold"
        style={{ color: theme.text, fontSize: "clamp(1rem, 2.8svh, 1.375rem)" }}
      >
        {t(locale, "nextViewing")}
      </h2>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto">
        {nextExhibition ? (
          <div className="flex shrink-0 flex-col gap-2">
            <div className="flex gap-3">
              <div
                className="flex w-[22%] max-w-[5.5rem] shrink-0 items-center justify-center overflow-hidden self-stretch"
                style={{
                  border: `1px solid ${theme.border}`,
                  background: `${theme.text}10`,
                  minHeight: "clamp(3.5rem, 10svh, 6rem)",
                }}
              >
                <img
                  src={nextExhibition.posterUrl}
                  alt=""
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p
                  className="m-0 font-semibold"
                  style={{ color: theme.text, fontSize: "clamp(0.875rem, 2.2svh, 0.9375rem)" }}
                >
                  {nextExhibition.title}
                </p>
                {nextGallery ? (
                  <p
                    className="m-0"
                    style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.8svh, 0.75rem)" }}
                  >
                    {nextGallery.name} · {nextGallery.region}
                  </p>
                ) : null}
                <p
                  className="m-0"
                  style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.8svh, 0.75rem)" }}
                >
                  {formatPeriod(nextExhibition.startDate, nextExhibition.endDate)}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="inline-flex h-9 w-fit shrink-0 items-center justify-center px-4 font-medium"
              style={{
                ...leafletPillStyle(theme, "secondary"),
                fontSize: "clamp(0.75rem, 1.8svh, 0.8125rem)",
              }}
              onClick={() => setNewsOpen(true)}
            >
              {newsOn ? t(locale, "newsOn") : t(locale, "newsReceive")}
            </button>
          </div>
        ) : null}

        {interestIds.length > 0 ? (
          <button
            type="button"
            className="inline-flex h-9 w-fit shrink-0 items-center justify-center px-4 font-medium"
            style={{
              ...leafletPillStyle(theme, "secondary"),
              fontSize: "clamp(0.75rem, 1.8svh, 0.8125rem)",
            }}
            onClick={openInterestInquiry}
          >
            {t(locale, "interestInquire")}
          </button>
        ) : null}

        <MockRegion>
          <div className="flex flex-col gap-2">
            <h3
              className="m-0 font-semibold"
              style={{ color: theme.text, fontSize: "clamp(0.8125rem, 2svh, 0.875rem)" }}
            >
              {t(locale, "recommended")}
            </h3>
            <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0">
              {recs.map((work) => (
                <li key={work.id}>
                  <button
                    type="button"
                    className="flex w-full flex-col gap-2 bg-transparent p-0 text-left"
                    onClick={() => setPeekId(work.id)}
                    aria-label={work.title}
                  >
                    <div
                      className="flex aspect-[3/4] w-full items-center justify-center overflow-hidden"
                      style={{
                        background: `${theme.text}10`,
                        border: `1px solid ${theme.border}`,
                        minHeight: "clamp(7rem, 20svh, 11rem)",
                      }}
                    >
                      {work.imageUrl ? (
                        <img
                          src={work.imageUrl}
                          alt=""
                          className="h-full w-full object-contain"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p
                        className="m-0 truncate font-medium"
                        style={{ color: theme.text, fontSize: "clamp(0.75rem, 1.8svh, 0.8125rem)" }}
                      >
                        {work.title}
                      </p>
                      {work.artistName ? (
                        <p
                          className="m-0 truncate"
                          style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.6svh, 0.75rem)" }}
                        >
                          {work.artistName}
                        </p>
                      ) : null}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </MockRegion>

        <div className="flex flex-col gap-2">
          <h3
            className="m-0 font-semibold"
            style={{ color: theme.text, fontSize: "clamp(0.8125rem, 2svh, 0.875rem)" }}
          >
            {t(locale, "cumulative", { n: result.cumulative.exhibitionCount })}
          </h3>
          <div className="flex flex-col gap-1.5">
            <p
              className="m-0 font-medium"
              style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.6svh, 0.75rem)" }}
            >
              {t(locale, "topEmotions")}
            </p>
            <div className="flex flex-wrap gap-2">
              {result.cumulative.topEmotions.map((e) => {
                const em = EMOTION_BY_ID[e.key as EmotionId];
                return (
                  <span
                    key={e.key}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1"
                    style={{
                      border: `1px solid ${theme.border}`,
                      color: theme.text,
                      fontSize: "clamp(0.75rem, 1.6svh, 0.75rem)",
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: em?.displayColor ?? theme.text }}
                    />
                    {emotionLabel(locale, e.key as EmotionId)}{" "}
                    {t(locale, "times", { n: e.count })}
                  </span>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <p
              className="m-0 font-medium"
              style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.6svh, 0.75rem)" }}
            >
              {t(locale, "topColors")}
            </p>
            <div className="flex flex-wrap gap-2">
              {result.cumulative.topColors.map((c) => {
                const swatch = COLOR_BY_NAME[c.key];
                return (
                  <span
                    key={c.key}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1"
                    style={{
                      border: `1px solid ${theme.border}`,
                      color: theme.text,
                      fontSize: "clamp(0.75rem, 1.6svh, 0.75rem)",
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5"
                      style={{
                        background: swatch?.hex ?? theme.text,
                        border: `1px solid ${theme.border}`,
                      }}
                    />
                    {c.key} {t(locale, "times", { n: c.count })}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {!readOnly ? (
        <div className="mt-auto flex shrink-0 flex-col gap-2 pb-3" data-next-cta>
          {archived ? (
            <Link
              href="/my-room/archive"
              className="inline-flex h-11 w-full items-center justify-center font-semibold"
              style={{
                ...leafletPillStyle(theme, "primary"),
                fontSize: "clamp(0.875rem, 2.2svh, 0.9375rem)",
              }}
            >
              {t(locale, "archive")}
            </Link>
          ) : (
            <button
              type="button"
              className="inline-flex h-11 w-full items-center justify-center font-semibold"
              style={{
                ...leafletPillStyle(theme, "primary"),
                fontSize: "clamp(0.875rem, 2.2svh, 0.9375rem)",
              }}
              onClick={onSave}
            >
              {t(locale, "saveMyRoom")}
            </button>
          )}
          <Link
            href={`/leaflets/${leafletId}/share`}
            data-share-cta
            className="inline-flex h-11 w-full items-center justify-center font-medium"
            style={{
              ...leafletPillStyle(theme, "secondary"),
              fontSize: "clamp(0.875rem, 2.2svh, 0.9375rem)",
            }}
          >
            {t(locale, "share")}
          </Link>
        </div>
      ) : null}

      {nextExhibition ? (
        <NewsSubscribeSheet
          open={newsOpen}
          onClose={() => setNewsOpen(false)}
          onSuccess={() => setTick((n) => n + 1)}
          theme={theme}
          leafletId={leafletId}
          exhibitionId={nextExhibition.id}
          role={app.role}
        />
      ) : null}

      <InquirySheet
        open={inquiryOpen}
        onClose={() => {
          setInquiryOpen(false);
          setTick((n) => n + 1);
        }}
        theme={theme}
        leafletId={leafletId}
        exhibitionId={exhibitionId}
        inquiredArtworkIds={interestIds}
        artworkTitles={titles}
        role={app.role}
      />

      <InquirySheet
        open={Boolean(peekInquiryId)}
        onClose={() => setPeekInquiryId(null)}
        theme={theme}
        leafletId={leafletId}
        exhibitionId={exhibitionId}
        inquiredArtworkIds={peekInquiryId ? [peekInquiryId] : []}
        artworkTitles={titles}
        role={app.role}
      />

      <ArtworkPeekSheet
        open={Boolean(peekWork)}
        onClose={() => setPeekId(null)}
        title={peekWork?.title ?? ""}
        artistName={peekWork?.artistName}
        imageUrl={peekWork?.imageUrl}
        description={peekWork?.description}
        actions={
          peekWork ? (
            <>
              <button
                type="button"
                className="btn btn-accent w-full"
                onClick={openPeekInquiry}
              >
                {t(locale, "inquire")}
              </button>
              <Link
                href={`/artworks/${peekWork.detailId}`}
                className="btn btn-secondary w-full"
                onClick={() => setPeekId(null)}
              >
                {t(locale, "artworkDetail")}
              </Link>
            </>
          ) : null
        }
      />
    </div>
  );
}
