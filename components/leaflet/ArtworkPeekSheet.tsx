"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useLeafletLocale } from "@/components/leaflet/LeafletLocaleContext";
import { useTranslatedText } from "@/components/leaflet/useTranslatedText";
import { t } from "@/lib/leaflet/i18n/messages";

/** 촬영 RecordSheet처럼 하단에서 올라오는 작품 설명 시트 */
export function ArtworkPeekSheet({
  open,
  title,
  artistName,
  imageUrl,
  description,
  actions,
  onClose,
}: {
  open: boolean;
  title: string;
  artistName?: string | null;
  imageUrl?: string | null;
  description?: string | null;
  actions?: ReactNode;
  onClose: () => void;
}) {
  const startY = useRef<number | null>(null);
  const locale = useLeafletLocale();
  const translated = useTranslatedText(description, locale);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end bg-[rgba(9,32,57,0.72)]"
      onClick={onClose}
    >
      <section
        className="flex max-h-[88svh] w-full flex-col rounded-t-3xl bg-surface-dark px-5 pt-4 pb-8 text-ink-on-dark"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onTouchStart={(e) => {
          startY.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(e) => {
          const y0 = startY.current;
          const y1 = e.changedTouches[0]?.clientY;
          startY.current = null;
          if (y0 != null && y1 != null && y1 - y0 > 64) onClose();
        }}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-hairline-on-dark" />

        <div className="flex gap-3">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt=""
              className="h-28 w-20 shrink-0 bg-canvas-dark-deep object-contain"
            />
          ) : (
            <div className="h-28 w-20 shrink-0 bg-canvas-dark-deep" />
          )}
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-[20px] font-semibold">{title}</h2>
            {artistName ? (
              <p className="m-0 mt-1 text-[14px] text-mute-on-dark">{artistName}</p>
            ) : null}
          </div>
        </div>

        <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
          {description?.trim() ? (
            <p className="m-0 text-[14px] leading-relaxed text-mute-on-dark">
              {translated}
            </p>
          ) : (
            <p className="m-0 text-[14px] text-mute-on-dark">
              {t(locale, "noDescription")}
            </p>
          )}
          {actions ? <div className="mt-6 flex flex-col gap-2">{actions}</div> : null}
        </div>
      </section>
    </div>
  );
}
