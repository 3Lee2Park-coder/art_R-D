"use client";

import { useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import type { LeafletLocale } from "@/lib/i18n/locale";
import type { ShareFormat } from "@/lib/share/formats";
import {
  GUIDE_PREVIEW_FRONT,
  GUIDE_PREVIEW_STACK,
  guidePreviewInput,
} from "@/lib/share/guidePreviewFixture";
import { renderShareCardCanvas } from "@/lib/share/renderShareCard";

const ORDER: ShareFormat[] = ["featured", "collage", "poster"];

function rotateToFront(front: ShareFormat): ShareFormat[] {
  const idx = ORDER.indexOf(front);
  if (idx < 0) return [...GUIDE_PREVIEW_STACK];
  const left = ORDER[(idx + ORDER.length - 1) % ORDER.length]!;
  const right = ORDER[(idx + 1) % ORDER.length]!;
  return [left, front, right];
}

/**
 * 5r 공유 카드 3장 겹침 미리보기 (guide·홈 공용).
 * 문구·데이터는 guidePreviewFixture 고정 샘플.
 */
export function StackedSharePreview({
  locale,
  maxWidth = "min(42vw, 168px)",
  className,
}: {
  locale: LeafletLocale;
  maxWidth?: string;
  className?: string;
}) {
  const [front, setFront] = useState<ShareFormat>(GUIDE_PREVIEW_FRONT);
  const [urls, setUrls] = useState<Partial<Record<ShareFormat, string>>>({});
  const urlsRef = useRef<string[]>([]);
  const touchX = useRef<number | null>(null);
  const reduceMotion = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];
    async function run() {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const next: Partial<Record<ShareFormat, string>> = {};
      await Promise.all(
        ORDER.map(async (format) => {
          try {
            const canvas = await renderShareCardCanvas(
              guidePreviewInput(format, locale, origin),
            );
            const url = canvas.toDataURL("image/png");
            created.push(url);
            next[format] = url;
          } catch {
            /* leave empty */
          }
        }),
      );
      if (cancelled) return;
      urlsRef.current = created;
      setUrls(next);
    }
    void run();
    return () => {
      cancelled = true;
      urlsRef.current = [];
    };
  }, [locale]);

  const stack = rotateToFront(front);
  const readyCount = ORDER.filter((f) => urls[f]).length;

  function go(delta: number) {
    const i = ORDER.indexOf(front);
    const next = ORDER[(i + delta + ORDER.length) % ORDER.length]!;
    if (urls[next]) setFront(next);
  }

  function selectFront(format: ShareFormat) {
    if (urls[format]) setFront(format);
  }

  function onTouchStart(e: TouchEvent) {
    touchX.current = e.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(e: TouchEvent) {
    const x0 = touchX.current;
    touchX.current = null;
    const x1 = e.changedTouches[0]?.clientX;
    if (x0 == null || x1 == null) return;
    const dx = x1 - x0;
    if (Math.abs(dx) < 40) return;
    go(dx < 0 ? 1 : -1);
  }

  return (
    <div className={className} data-stacked-share-preview>
      <div
        className="stacked-share-frame relative mx-auto w-full"
        style={{
          maxWidth,
          aspectRatio: "9 / 16",
          minHeight: 140,
        }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {readyCount === 0 ? (
          <div
            className="absolute inset-[8%] rounded-2xl"
            style={{ background: "rgba(255,255,255,0.06)" }}
            aria-hidden
          />
        ) : null}

        {stack.map((format, i) => {
          const src = urls[format];
          if (!src) return null;
          const role = i === 0 ? "left" : i === 1 ? "front" : "right";
          const isFront = role === "front";
          const transform = reduceMotion
            ? isFront
              ? "translateX(0) scale(1)"
              : "translateX(0) scale(0.92)"
            : role === "left"
              ? "translateX(-18%) translateY(6%) rotate(-8deg) scale(0.86)"
              : role === "right"
                ? "translateX(18%) translateY(6%) rotate(8deg) scale(0.86)"
                : "translateX(0) translateY(0) rotate(0deg) scale(1)";
          const z = isFront ? 3 : 1;
          const opacity = reduceMotion && !isFront ? 0 : isFront ? 1 : 0.72;
          return (
            <button
              key={format}
              type="button"
              aria-label={format}
              aria-pressed={isFront}
              className="absolute inset-0 overflow-hidden rounded-2xl border-0 bg-transparent p-0"
              style={{
                zIndex: z,
                transform,
                opacity,
                boxShadow: isFront
                  ? "0 18px 40px rgba(0,0,0,0.35)"
                  : "0 10px 24px rgba(0,0,0,0.25)",
                transition: reduceMotion
                  ? "opacity 120ms linear"
                  : "transform 280ms ease, opacity 200ms ease",
                pointerEvents: isFront || !reduceMotion ? "auto" : "none",
              }}
              onClick={() => {
                if (!isFront) selectFront(format);
              }}
            >
              <img
                src={src}
                alt=""
                draggable={false}
                className="h-full w-full rounded-2xl object-cover"
              />
            </button>
          );
        })}
      </div>

      <div
        className="mt-2 flex items-center justify-center gap-2"
        role="tablist"
        aria-label="미리보기"
      >
        {ORDER.map((format) => {
          const on = front === format;
          const enabled = Boolean(urls[format]);
          return (
            <button
              key={format}
              type="button"
              role="tab"
              aria-selected={on}
              aria-label={format}
              disabled={!enabled}
              className="block h-1.5 rounded-full border-0 p-0"
              style={{
                width: on ? 16 : 6,
                background: on ? "#F6CD52" : "rgba(255,255,255,0.35)",
                opacity: enabled ? 1 : 0.35,
              }}
              onClick={() => selectFront(format)}
            />
          );
        })}
      </div>
    </div>
  );
}
