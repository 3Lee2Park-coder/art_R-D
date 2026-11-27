"use client";

import { useMemo, useState } from "react";
import { ArtworkPeekSheet } from "@/components/leaflet/ArtworkPeekSheet";
import { EmotionMap } from "@/components/leaflet/EmotionMap";
import { InquirySheet } from "@/components/leaflet/InquirySheet";
import { useLeafletLocale } from "@/components/leaflet/LeafletLocaleContext";
import type { LeafletTheme } from "@/components/leaflet/theme";
import { useApp } from "@/components/providers";
import { MockRegion } from "@/components/ui";
import type { LeafletResult } from "@/lib/leaflet/buildLeafletResult";
import { COLOR_BY_NAME } from "@/lib/leaflet/colors";
import { similarReasonLabel, t } from "@/lib/leaflet/i18n/messages";
import { recordInquiryOpen } from "@/lib/leaflet/inquiry";
import type { Artist, Artwork } from "@/lib/types";

export function EmotionsCard({
  result,
  theme,
  similarArtwork,
  similarArtist,
  leafletId,
  exhibitionId,
}: {
  result: LeafletResult;
  theme: LeafletTheme;
  similarArtwork?: Artwork;
  similarArtist?: Artist;
  leafletId: string;
  exhibitionId: string;
}) {
  const app = useApp();
  const locale = useLeafletLocale();
  const [peekOpen, setPeekOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const sum = result.topColors.reduce((s, c) => s + c.percent, 0) || 1;
  const normalized = result.topColors.map((c) => ({
    ...c,
    share: (c.percent / sum) * 100,
  }));

  const inquiredIds = useMemo(
    () => (similarArtwork ? [similarArtwork.id] : [result.similar.artworkId]),
    [similarArtwork, result.similar.artworkId],
  );

  const artworkTitles = useMemo(() => {
    const map: Record<string, string> = {};
    for (const a of app.artworks) map[a.id] = a.title;
    if (similarArtwork) map[similarArtwork.id] = similarArtwork.title;
    return map;
  }, [app.artworks, similarArtwork]);

  function openInquiry() {
    recordInquiryOpen({
      leafletId,
      exhibitionId,
      role: app.role,
    });
    setPeekOpen(false);
    setInquiryOpen(true);
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <h2
        className="m-0 shrink-0 font-semibold"
        style={{ color: theme.text, fontSize: "clamp(1rem, 2.8svh, 1.375rem)" }}
      >
        {t(locale, "myEmotions")}
      </h2>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <EmotionMap counts={result.emotionCounts} theme={theme} />
      </div>

      <div className="flex shrink-0 flex-col gap-2">
        <h3
          className="m-0 font-semibold"
          style={{ color: theme.text, fontSize: "clamp(0.8125rem, 2svh, 0.875rem)" }}
        >
          {t(locale, "myColors")}
        </h3>
        <div className="flex w-full gap-1">
          {normalized.map((c) => {
            const swatch = COLOR_BY_NAME[c.name];
            return (
              <div key={c.name} className="flex min-w-0 flex-col gap-1" style={{ width: `${c.share}%` }}>
                <div
                  className="h-4 w-full"
                  style={{
                    background: swatch?.hex ?? "#888",
                    border: `1px solid ${theme.text}59`,
                  }}
                />
                <p
                  className="m-0 truncate leading-tight"
                  style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.6svh, 0.75rem)" }}
                  title={`${c.name} ${c.percent}%`}
                >
                  {c.name}
                </p>
                <p
                  className="m-0"
                  style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.6svh, 0.75rem)" }}
                >
                  {c.percent}%
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <MockRegion>
        <div className="flex shrink-0 flex-col gap-2">
          <h3
            className="m-0 font-semibold"
            style={{ color: theme.text, fontSize: "clamp(0.8125rem, 2svh, 0.875rem)" }}
          >
            {t(locale, "similarWork")}
          </h3>
          <button
            type="button"
            className="flex w-full flex-col gap-2 bg-transparent p-0 text-left"
            onClick={() => setPeekOpen(true)}
            aria-label={`${similarArtwork?.title ?? result.similar.artworkId}`}
          >
            <div
              className="flex aspect-[4/5] w-full max-h-[clamp(9rem,28svh,14rem)] items-center justify-center overflow-hidden"
              style={{
                border: `1px solid ${theme.border}`,
                background: `${theme.text}10`,
              }}
            >
              {similarArtwork ? (
                <img
                  src={similarArtwork.imageUrl}
                  alt=""
                  className="h-full w-full object-contain"
                />
              ) : null}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <p
                className="m-0 font-medium"
                style={{ color: theme.text, fontSize: "clamp(0.8125rem, 2svh, 0.875rem)" }}
              >
                {similarArtwork?.title ?? result.similar.artworkId}
              </p>
              {similarArtist ? (
                <p
                  className="m-0"
                  style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.6svh, 0.75rem)" }}
                >
                  {similarArtist.name}
                </p>
              ) : null}
              <p
                className="m-0 leading-snug"
                style={{ color: theme.aux, fontSize: "clamp(0.75rem, 1.8svh, 0.75rem)" }}
              >
                {similarReasonLabel(locale, result.similar.reason)}
              </p>
            </div>
          </button>
        </div>
      </MockRegion>

      <ArtworkPeekSheet
        open={peekOpen}
        onClose={() => setPeekOpen(false)}
        title={similarArtwork?.title ?? result.similar.artworkId}
        artistName={similarArtist?.name}
        imageUrl={similarArtwork?.imageUrl}
        description={similarArtwork?.description}
        actions={
          <button type="button" className="btn btn-accent w-full" onClick={openInquiry}>
            {t(locale, "inquire")}
          </button>
        }
      />

      <InquirySheet
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        theme={theme}
        leafletId={leafletId}
        exhibitionId={exhibitionId}
        inquiredArtworkIds={inquiredIds}
        artworkTitles={artworkTitles}
        role={app.role}
      />
    </div>
  );
}
