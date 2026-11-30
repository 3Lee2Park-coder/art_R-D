"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { HOME_COPY } from "@/components/home/homeCopy";
import { SectionHeader, Shelf } from "@/components/ui";
import {
  homeTypeSamples,
  typeSampleFallbackColor,
} from "@/lib/home/typeSamples";
import { oneLinerLabel, t, typeNameLabel } from "@/lib/leaflet/i18n/messages";
import type { TypeName } from "@/lib/leaflet/typeTable";
import { guidePreviewInput } from "@/lib/share/guidePreviewFixture";
import { renderShareCardCanvas } from "@/lib/share/renderShareCard";

const DISPLAY_WIDTH = 480;
const FIRST_BATCH = 3;
const CONCURRENCY = 2;
const RENDER_TIMEOUT_MS = 1500;

async function canvasToDisplayUrl(canvas: HTMLCanvasElement): Promise<string> {
  const scale = DISPLAY_WIDTH / canvas.width;
  const w = DISPLAY_WIDTH;
  const h = Math.round(canvas.height * scale);
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d");
  if (!ctx) return canvas.toDataURL("image/png");
  ctx.drawImage(canvas, 0, 0, w, h);
  return new Promise((resolve, reject) => {
    out.toBlob((blob) => {
      if (!blob) {
        reject(new Error("blob"));
        return;
      }
      resolve(URL.createObjectURL(blob));
    }, "image/png");
  });
}

function FallbackCard({ typeName }: { typeName: TypeName }) {
  return (
    <div
      className="home-type-card home-type-card-fallback"
      style={{ background: typeSampleFallbackColor(typeName) }}
      aria-hidden
    >
      <p className="home-type-fallback-kicker">{t("ko", "yourViewingType")}</p>
      <p className="home-type-fallback-name">{typeNameLabel("ko", typeName)}</p>
      <p className="home-type-fallback-line">{oneLinerLabel("ko", typeName)}</p>
    </div>
  );
}

function Placeholder() {
  return <div className="home-type-card home-type-card-placeholder" aria-hidden />;
}

function MemberTypeCard({ typeName }: { typeName: TypeName }) {
  const [url, setUrl] = useState<string | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    const timer = window.setTimeout(() => {
      if (!cancelled && !objectUrl) setFallback(true);
    }, RENDER_TIMEOUT_MS);

    void (async () => {
      try {
        const input = guidePreviewInput("collage", "ko", window.location.origin);
        input.copy = {
          ...input.copy,
          typeName: typeNameLabel("ko", typeName),
          oneLiner: oneLinerLabel("ko", typeName),
        };
        const canvas = await renderShareCardCanvas(input);
        objectUrl = await canvasToDisplayUrl(canvas);
        if (!cancelled) {
          window.clearTimeout(timer);
          setUrl(objectUrl);
        }
      } catch {
        if (!cancelled) setFallback(true);
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [typeName]);

  if (fallback && !url) return <FallbackCard typeName={typeName} />;
  if (!url) return <Placeholder />;
  return (
    <img
      src={url}
      alt={typeNameLabel("ko", typeName)}
      className="home-type-card-img home-type-member-img"
      draggable={false}
    />
  );
}

const GUEST_SAMPLES = homeTypeSamples();

function GuestTypeCarousel() {
  const [urls, setUrls] = useState<Partial<Record<TypeName, string>>>({});
  const [useFallback, setUseFallback] = useState(false);
  const objectUrls = useRef<string[]>([]);
  const started = useRef<Set<TypeName>>(new Set());
  const done = useRef<Set<TypeName>>(new Set());
  const queue = useRef<TypeName[]>([]);
  const inFlight = useRef(0);
  const cancelled = useRef(false);
  const fallbackOn = useRef(false);
  const pumpRef = useRef<() => void>(() => {});

  pumpRef.current = () => {
    if (fallbackOn.current || cancelled.current) return;
    while (inFlight.current < CONCURRENCY && queue.current.length > 0) {
      const name = queue.current.shift()!;
      if (done.current.has(name)) continue;
      inFlight.current += 1;
      void (async () => {
        try {
          const input = guidePreviewInput(
            "collage",
            "ko",
            window.location.origin,
          );
          input.copy = {
            ...input.copy,
            typeName: typeNameLabel("ko", name),
            oneLiner: oneLinerLabel("ko", name),
          };
          const canvas = await renderShareCardCanvas(input);
          if (cancelled.current || fallbackOn.current) return;
          const url = await canvasToDisplayUrl(canvas);
          if (cancelled.current || fallbackOn.current) {
            URL.revokeObjectURL(url);
            return;
          }
          objectUrls.current.push(url);
          done.current.add(name);
          setUrls((prev) => ({ ...prev, [name]: url }));
        } catch {
          started.current.delete(name);
        } finally {
          inFlight.current -= 1;
          pumpRef.current();
        }
      })();
    }
  };

  const enqueue = useCallback((name: TypeName) => {
    if (fallbackOn.current || started.current.has(name)) return;
    started.current.add(name);
    queue.current.push(name);
    pumpRef.current();
  }, []);

  useEffect(() => {
    cancelled.current = false;
    fallbackOn.current = false;
    const first = GUEST_SAMPLES.slice(0, FIRST_BATCH);
    first.forEach(enqueue);

    const timer = window.setTimeout(() => {
      const ready = first.filter((n) => done.current.has(n)).length;
      if (ready < FIRST_BATCH) {
        fallbackOn.current = true;
        setUseFallback(true);
        objectUrls.current.forEach((u) => URL.revokeObjectURL(u));
        objectUrls.current = [];
        setUrls({});
      }
    }, RENDER_TIMEOUT_MS);

    return () => {
      cancelled.current = true;
      window.clearTimeout(timer);
      objectUrls.current.forEach((u) => URL.revokeObjectURL(u));
      objectUrls.current = [];
    };
  }, [enqueue]);

  const setSlotRef = useCallback(
    (name: TypeName, el: HTMLDivElement | null) => {
      if (!el || useFallback) return;
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            enqueue(name);
            io.disconnect();
          }
        },
        { rootMargin: "240px" },
      );
      io.observe(el);
    },
    [enqueue, useFallback],
  );

  return (
    <section className="home-section" id="home-types" data-home-section="H-7">
      <div className="page-wrap max-w-[1440px]">
        <SectionHeader title={t("ko", "yourViewingType")} />
        <div className="home-type-shelf">
          <Shelf>
            {GUEST_SAMPLES.map((name) => (
              <div
                key={name}
                className="home-type-slot"
                ref={(el) => setSlotRef(name, el)}
                aria-hidden
              >
                {useFallback ? (
                  <FallbackCard typeName={name} />
                ) : urls[name] ? (
                  <img
                    src={urls[name]}
                    alt={typeNameLabel("ko", name)}
                    className="home-type-card-img"
                    draggable={false}
                  />
                ) : (
                  <Placeholder />
                )}
              </div>
            ))}
          </Shelf>
        </div>
      </div>
    </section>
  );
}

export function HomeTypeCarousel({
  memberTypeName,
}: {
  memberTypeName: TypeName | null;
}) {
  if (memberTypeName) {
    return (
      <section
        className="home-section"
        id="home-types"
        data-home-section="H-7"
      >
        <div className="page-wrap max-w-[1440px]">
          <SectionHeader title={HOME_COPY.myTypeTitle} />
          <div className="home-type-member">
            <MemberTypeCard typeName={memberTypeName} />
            <Link href="/my-room" className="btn btn-primary">
              {HOME_COPY.myRoom}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return <GuestTypeCarousel />;
}
