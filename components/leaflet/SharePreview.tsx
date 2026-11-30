"use client";

import { useEffect, useMemo, useState } from "react";
import { useLeafletLocale } from "@/components/leaflet/LeafletLocaleContext";
import { formatDate } from "@/lib/format";
import {
  oneLinerLabel,
  t,
  typeNameLabel,
} from "@/lib/leaflet/i18n/messages";
import {
  defaultShareFormat,
  recordPhotoUrls,
  shareFormatAvailability,
  type ShareFormat,
} from "@/lib/share/formats";
import {
  renderShareCardCanvas,
  shareFilename,
  type ShareCardCopy,
} from "@/lib/share/renderShareCard";
import type { Leaflet } from "@/lib/types";

export function SharePreview({
  leaflet,
  exhibitionTitle,
  galleryName,
  posterUrl,
  themeColorName,
}: {
  leaflet: Leaflet;
  exhibitionTitle: string;
  galleryName: string;
  posterUrl?: string | null;
  themeColorName?: string | null;
}) {
  const locale = useLeafletLocale();
  const photos = useMemo(
    () => recordPhotoUrls(leaflet.records),
    [leaflet.records],
  );
  const avail = useMemo(
    () =>
      shareFormatAvailability({
        myPhotoUrl: leaflet.myPhotoUrl,
        recordPhotoUrls: photos,
      }),
    [leaflet.myPhotoUrl, photos],
  );
  const [format, setFormat] = useState<ShareFormat>(() =>
    defaultShareFormat({
      myPhotoUrl: leaflet.myPhotoUrl,
      recordPhotoUrls: photos,
    }),
  );
  const [featuredUrl, setFeaturedUrl] = useState<string | null>(
    leaflet.myPhotoUrl ?? photos[0] ?? null,
  );
  const [pickOpen, setPickOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const copy: ShareCardCopy = useMemo(() => {
    const typeName = leaflet.result?.typeName ?? "";
    return {
      typeName: typeNameLabel(locale, typeName),
      oneLiner: oneLinerLabel(locale, typeName),
      exhibitionTitle,
      galleryName,
      visitDateLabel: formatDate(leaflet.visitDate),
      yourType: t(locale, "yourViewingType"),
      colorsLabel: t(locale, "colorsIGathered"),
      wordmark: "RestArt",
    };
  }, [locale, leaflet.result?.typeName, leaflet.visitDate, exhibitionTitle, galleryName]);

  useEffect(() => {
    if (!avail[format]) {
      setFormat(
        defaultShareFormat({
          myPhotoUrl: leaflet.myPhotoUrl,
          recordPhotoUrls: photos,
        }),
      );
    }
  }, [avail, format, leaflet.myPhotoUrl, photos]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!leaflet.exhibitionId) return;
      setBusy(true);
      setPreviewUrl(null);
      try {
        const canvas = await renderShareCardCanvas({
          format,
          copy,
          myPhotoUrl: leaflet.myPhotoUrl,
          recordPhotoUrls: photos,
          featuredPhotoUrl: featuredUrl,
          posterUrl,
          themeColorName,
          exhibitionId: leaflet.exhibitionId,
          origin: typeof window !== "undefined" ? window.location.origin : "",
        });
        if (cancelled) return;
        setPreviewUrl(canvas.toDataURL("image/png"));
      } catch {
        if (!cancelled) setPreviewUrl(null);
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [
    format,
    copy,
    leaflet.myPhotoUrl,
    leaflet.exhibitionId,
    photos,
    featuredUrl,
    posterUrl,
    themeColorName,
  ]);

  function selectFormat(next: ShareFormat) {
    if (!avail[next]) return;
    if (next === "featured" && !leaflet.myPhotoUrl && photos.length > 0) {
      setPickOpen(true);
    }
    setFormat(next);
  }

  async function blobFromPreview(): Promise<Blob | null> {
    if (!previewUrl) return null;
    const res = await fetch(previewUrl);
    return res.blob();
  }

  async function saveImage() {
    const blob = await blobFromPreview();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = shareFilename(exhibitionTitle);
    a.click();
    URL.revokeObjectURL(url);
  }

  async function shareImage() {
    const blob = await blobFromPreview();
    if (!blob) return;
    const file = new File([blob], shareFilename(exhibitionTitle), {
      type: "image/png",
    });
    const canFiles =
      typeof navigator !== "undefined" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] });
    if (canFiles && navigator.share) {
      try {
        await navigator.share({ files: [file], title: t(locale, "shareTitle") });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await saveImage();
  }

  const labels: Record<ShareFormat, string> = {
    collage: t(locale, "shareFormatCollage"),
    featured: t(locale, "shareFormatFeatured"),
    poster: t(locale, "shareFormatPoster"),
  };

  return (
    <div
      className="mx-auto flex w-full max-w-[480px] flex-col px-4"
      style={{
        minHeight: "100svh",
        paddingTop: "max(1rem, env(safe-area-inset-top))",
        paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
      }}
      data-share-preview
    >
      <h1 className="m-0 shrink-0 text-[20px] font-semibold">{t(locale, "shareTitle")}</h1>

      <div
        className="relative mx-auto mt-3 min-h-0 w-full flex-1 overflow-hidden rounded-2xl bg-canvas-dark-deep"
        style={{
          maxWidth: 300,
          maxHeight: "min(52svh, 480px)",
          aspectRatio: "9 / 16",
        }}
        data-share-preview-card
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt=""
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[13px] text-mute-on-dark">
            {busy ? "…" : "—"}
          </div>
        )}
      </div>

      <div className="mt-3 shrink-0 grid grid-cols-3 gap-2" data-share-format-tabs>
        {(["collage", "featured", "poster"] as ShareFormat[]).map((f) => {
          const on = format === f;
          const enabled = avail[f];
          return (
            <button
              key={f}
              type="button"
              disabled={!enabled}
              className="flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-[12px] font-medium"
              style={{
                opacity: enabled ? 1 : 0.35,
                borderColor: on ? "var(--accent, #c45c26)" : "rgba(255,255,255,0.15)",
                background: on ? "rgba(255,255,255,0.08)" : "transparent",
              }}
              onClick={() => selectFormat(f)}
            >
              {labels[f]}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex shrink-0 flex-col gap-2" data-share-actions>
        <button type="button" className="btn btn-secondary w-full" onClick={() => void saveImage()}>
          {t(locale, "saveImage")}
        </button>
        <button type="button" className="btn btn-accent w-full" onClick={() => void shareImage()}>
          {t(locale, "share")}
        </button>
      </div>

      {pickOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/50"
          onClick={() => setPickOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl bg-surface-dark p-4 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-3 gap-2">
              {photos.map((url) => (
                <button
                  key={url}
                  type="button"
                  className="aspect-square overflow-hidden bg-canvas-dark-deep p-0"
                  onClick={() => {
                    setFeaturedUrl(url);
                    setPickOpen(false);
                  }}
                >
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
