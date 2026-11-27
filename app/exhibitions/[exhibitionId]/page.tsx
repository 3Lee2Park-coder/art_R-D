"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArtworkCard } from "@/components/cards";
import { useTranslatedText } from "@/components/leaflet/useTranslatedText";
import { useApp } from "@/components/providers";
import { Frame, PageTitle, SectionHeader, Shelf, SiteFooter } from "@/components/ui";
import { exhibitionReturnPath, formatPeriod, oneParam } from "@/lib/format";
import {
  LEAFLET_LOCALES,
  LOCALE_BUTTON_LABELS,
  type LeafletLocale,
} from "@/lib/i18n/locale";
import { readSessionLocale, writeSessionLocale } from "@/lib/i18n/leafletLocale";
import { t } from "@/lib/leaflet/i18n/messages";
import {
  canUseLeafletService,
  isContractEnded,
} from "@/lib/leaflet/galleryContract";
import { KEYS } from "@/lib/storage";

/** [가안] t186u-4 */
const EXPIRED_QR_MESSAGE = "만료된 QR입니다";
/** [가안] t186u-4 */
const UNREGISTERED_RECORD_CTA = "미등록 전시 등록하기";

export default function ExhibitionPage() {
  const id = oneParam(useParams<{ exhibitionId: string }>().exhibitionId);
  const searchParams = useSearchParams();
  const fromQr = searchParams.get("from") === "qr";
  const router = useRouter();
  const app = useApp();
  const exhibition = app.exhibitions.find((item) => item.id === id);
  const [locale, setLocale] = useState<LeafletLocale>("ko");

  useEffect(() => {
    if (fromQr) app.markQr(id);
  }, [app, fromQr, id]);

  useEffect(() => {
    setLocale(readSessionLocale());
  }, []);

  const translatedDescription = useTranslatedText(
    exhibition?.description,
    locale,
  );

  if (!exhibition) {
    return (
      <Frame>
        <PageTitle title="전시" />
        <p>전시를 찾을 수 없습니다.</p>
      </Frame>
    );
  }

  const gallery = exhibition.galleryId
    ? app.galleries.find((item) => item.id === exhibition.galleryId)
    : undefined;
  const works = app.artworks.filter((item) => item.exhibitionId === exhibition.id);
  const contractExpired = fromQr && isContractEnded(gallery);
  const canStart = fromQr && canUseLeafletService(exhibition, gallery);
  const showQrNote =
    !fromQr && canUseLeafletService(exhibition, gallery);
  const wanted = app.wantedIds.includes(exhibition.id);

  function pickLocale(next: LeafletLocale) {
    setLocale(next);
    writeSessionLocale(next);
  }

  function start() {
    writeSessionLocale(locale);
    const base = `/exhibitions/${exhibition!.id}`;
    const qs = searchParams.toString();
    const suffix = qs ? `?${qs}` : "?from=qr";
    app.ensureVisit(exhibition!.id);
    const scenario = searchParams.get("scenario");
    if (scenario) app.setScenario(scenario);
    if (app.role === "visitor-member" && app.consentVersion) {
      router.push(app.guideHidden ? `${base}/hub${suffix}` : `${base}/guide${suffix}`);
      return;
    }
    router.push(`${base}/consent${suffix}`);
  }

  function goUnregisteredRecord() {
    const show = exhibition!;
    const q = new URLSearchParams();
    q.set("title", show.title);
    q.set("venue", show.venue);
    q.set("start", show.startDate);
    q.set("end", show.endDate);
    router.push(`/record/new?${q.toString()}`);
  }

  return (
    <>
      <div className="keyvisual">
        <img src={exhibition.posterUrl} alt={exhibition.title} />
      </div>
      <Frame width="read" className="!pb-0">
        <PageTitle
          title={exhibition.title}
          kicker={gallery?.name}
          lead={
            exhibition.description
              ? translatedDescription
              : undefined
          }
        />
        <p className="caption">
          {formatPeriod(exhibition.startDate, exhibition.endDate)}
          <br />
          {exhibition.venue}
          {exhibition.ended ? " · 종료" : ""}
        </p>
        {contractExpired ? (
          <div className="mt-6 flex flex-col items-start gap-3">
            <p className="m-0">{EXPIRED_QR_MESSAGE}</p>
            <button type="button" className="btn btn-primary" onClick={goUnregisteredRecord}>
              {UNREGISTERED_RECORD_CTA}
            </button>
          </div>
        ) : null}
        {canStart ? (
          <div className="mt-6 flex flex-col items-start gap-3">
            <div className="flex flex-wrap gap-2">
              {LEAFLET_LOCALES.map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`btn min-h-10 px-3 ${locale === code ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => pickLocale(code)}
                >
                  {LOCALE_BUTTON_LABELS[code]}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-primary" onClick={start}>
              {t(locale, "enter")}
            </button>
            {/* 미정: 인앱 브라우저 세션 */}
            <div className="flex gap-4 text-[13px]">
              <button
                type="button"
                className="link bg-transparent p-0 font-normal text-[13px] opacity-70"
                onClick={() => {
                  writeSessionLocale(locale);
                  localStorage.setItem(
                    KEYS.returnTo,
                    exhibitionReturnPath(exhibition.id, searchParams.toString()),
                  );
                  router.push("/login");
                }}
              >
                {t(locale, "login")}
              </button>
              <button
                type="button"
                className="link bg-transparent p-0 font-normal text-[13px] opacity-70"
                onClick={() => {
                  writeSessionLocale(locale);
                  localStorage.setItem(
                    KEYS.returnTo,
                    exhibitionReturnPath(exhibition.id, searchParams.toString()),
                  );
                  router.push("/signup");
                }}
              >
                {t(locale, "signup")}
              </button>
            </div>
          </div>
        ) : null}
        {showQrNote ? (
          <div className="mt-6 flex flex-col items-start gap-3">
            <p className="m-0">전시장 입구의 QR로 입장하면 리플릿을 만들 수 있습니다.</p>
            <button type="button" className="btn btn-secondary" onClick={() => app.toggleWanted(exhibition.id)}>
              {wanted ? "저장됨" : "가고 싶은 전시"}
            </button>
          </div>
        ) : null}
        {exhibition.status === "uncontracted" && !exhibition.ended ? (
          <Link href={`/record/leaflet?exhibition=${exhibition.id}`} className="btn btn-primary mt-6">
            기록하기
          </Link>
        ) : null}
      </Frame>
      {works.length ? (
        <Frame className="mt-14">
          <SectionHeader title="작품" />
          <Shelf>
            {works.map((artwork) => (
              <ArtworkCard key={artwork.id} shelf artwork={artwork} artistName={app.artists.find((item) => item.id === artwork.artistId)?.name} />
            ))}
          </Shelf>
        </Frame>
      ) : (
        <div className="h-14" />
      )}
      <SiteFooter />
    </>
  );
}
