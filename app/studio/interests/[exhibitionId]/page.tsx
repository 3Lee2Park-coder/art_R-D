"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/providers";
import { Frame, PageTitle } from "@/components/ui";
import {
  buildInterestsAnalytics,
  buildRecommendationHistoryRows,
  interestsArtworkCsvRows,
  recommendationHistoryCsvRows,
  type InterestsAnalytics,
} from "@/lib/leaflet/analytics/interests";
import { readExhibitionReportSource } from "@/lib/leaflet/exhibitionReportSource";
import {
  canViewExhibitionReport,
  REPORT_ACCESS_DENIED,
} from "@/lib/leaflet/reportAccess";
import { oneParam } from "@/lib/format";
import { downloadCsv } from "@/lib/studio/exportCsv";

function fmtDwell(sec: number | null, samples: number): string {
  if (sec == null || samples <= 0) return "추정 불가";
  if (sec < 60) return `${Math.round(sec)}초`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return s ? `${m}분 ${s}초` : `${m}분`;
}

export default function InterestsPage() {
  const id = oneParam(useParams<{ exhibitionId: string }>().exhibitionId);
  const app = useApp();
  const exhibition = app.exhibitions.find((e) => e.id === id);
  const gallery = app.galleries.find((g) => g.id === app.myGalleryId);
  const allowed = useMemo(
    () =>
      canViewExhibitionReport({
        role: app.role,
        myGalleryId: app.myGalleryId,
        contractState: gallery?.contractState,
        exhibitionGalleryId: exhibition?.galleryId,
      }),
    [app.role, app.myGalleryId, gallery?.contractState, exhibition?.galleryId],
  );
  const [model, setModel] = useState<InterestsAnalytics | null>(null);

  const exhibitionArtworkIds = useMemo(
    () =>
      new Set(
        app.artworks.filter((a) => a.exhibitionId === id).map((a) => a.id),
      ),
    [app.artworks, id],
  );

  useEffect(() => {
    if (!app.ready || !allowed) {
      setModel(null);
      return;
    }
    const cutoff =
      gallery?.contractState === "ended" ? gallery.contractEndAt : null;
    const source = readExhibitionReportSource(id, undefined, {
      contractEndAt: cutoff,
    });
    setModel(buildInterestsAnalytics(source));
  }, [app.ready, allowed, id, gallery?.contractState, gallery?.contractEndAt]);

  function exportArtworks() {
    if (!model) return;
    downloadCsv("restart-artwork-interests.csv", interestsArtworkCsvRows(model));
  }

  function exportRecommendations() {
    if (!allowed) return;
    const cutoff =
      gallery?.contractState === "ended" ? gallery.contractEndAt : null;
    const source = readExhibitionReportSource(id, undefined, {
      contractEndAt: cutoff,
    });
    downloadCsv(
      "restart-recommendation-history.csv",
      recommendationHistoryCsvRows(buildRecommendationHistoryRows(source)),
    );
  }

  if (!allowed || !exhibition) {
    return (
      <Frame width="utility">
        <PageTitle title="작품 관심 분석" />
        <p>{REPORT_ACCESS_DENIED}</p>
      </Frame>
    );
  }

  const artworkRows = (model?.artworkRows ?? []).filter((r) =>
    exhibitionArtworkIds.has(r.artworkId),
  );
  const similarRows = model?.similarRows ?? [];
  const similarTotal = similarRows.reduce((n, r) => n + r.exposureCount, 0);
  const similarInterest = similarRows.reduce((n, r) => n + r.interestAfter, 0);
  const similarInquiry = similarRows.reduce((n, r) => n + r.inquiryAfter, 0);
  const similarRate =
    similarTotal > 0 ? Math.round((similarInterest / similarTotal) * 100) : 0;

  return (
    <Frame width="utility">
      <div className="flex flex-wrap items-start justify-between gap-3 page-headline">
        <div>
          <h1>작품 관심 분석</h1>
          <p className="lead">
            작품 촬영 기록과 관심 등록·문의, 리플릿에 노출된 “가장 닮은 작품” 추천
            성과를 함께 확인합니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary" onClick={exportArtworks}>
            작품 데이터 내보내기
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={exportRecommendations}
          >
            추천 이력 내보내기
          </button>
        </div>
      </div>

      {model ? (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <small>작품 기록</small>
              <b>{model.totalRecords}회</b>
            </div>
            <div className="kpi-card">
              <small>관심 등록</small>
              <b>{model.totalInterests}건</b>
            </div>
            <div className="kpi-card">
              <small>기록→관심 비율</small>
              <b>
                {model.overallRecordToInterestRate == null
                  ? "데이터 부족"
                  : `${model.overallRecordToInterestRate}%`}
              </b>
            </div>
            <div className="kpi-card">
              <small>작품 문의</small>
              <b>{model.totalInquiries}건</b>
            </div>
          </div>

          <div className="studio-section-card">
            <h2>작품별 관람·관심 데이터</h2>
            <p className="section-sub">촬영 기록 · 관심 등록 · 문의 · 감성 · 체류</p>
            {artworkRows.length === 0 ? (
              <p className="studio-empty">해당 전시에 집계할 작품 기록이 없습니다.</p>
            ) : (
              <div className="table-wrap">
                <table className="studio-table">
                  <thead>
                    <tr>
                      <th>작품</th>
                      <th>촬영 기록(카드 2)</th>
                      <th>관심 등록</th>
                      <th>기록→관심 비율</th>
                      <th>문의</th>
                      <th>평균 체류 추정</th>
                      <th>대표 감성</th>
                    </tr>
                  </thead>
                  <tbody>
                    {artworkRows.map((r) => {
                      const art = app.artworks.find((a) => a.id === r.artworkId);
                      const artist = art
                        ? app.artists.find((a) => a.id === art.artistId)?.name
                        : null;
                      return (
                        <tr key={r.artworkId}>
                          <td>
                            <div className="rank-row" style={{ border: 0, padding: 0 }}>
                              {art?.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img className="work-thumb" src={art.imageUrl} alt="" />
                              ) : (
                                <div className="work-thumb" />
                              )}
                              <div>
                                <b>{art?.title ?? r.title}</b>
                                <div className="text-mute" style={{ fontSize: 9 }}>
                                  {artist ?? ""}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <b>{r.recordCount}</b>회
                          </td>
                          <td>{r.interestCount}건</td>
                          <td>
                            <b>
                              {r.recordToInterestRate == null
                                ? "데이터 부족"
                                : `${r.recordToInterestRate}%`}
                            </b>
                          </td>
                          <td>{r.inquiryCount}건</td>
                          <td>{fmtDwell(r.averageDwellSec, r.dwellSampleCount)}</td>
                          <td>
                            <span className="badge">
                              {r.topEmotionLabel ?? "응답 없음"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="studio-section-card">
            <h2>가장 닮은 작품 추천 분석</h2>
            <p className="section-sub">리플릿 추천 노출 기준</p>
            <div className="kpi-grid">
              <div className="kpi-card">
                <small>추천 노출</small>
                <b>{similarTotal}회</b>
              </div>
              <div className="kpi-card">
                <small>추천 후 관심 등록</small>
                <b>{similarInterest}회</b>
              </div>
              <div className="kpi-card">
                <small>추천→관심 비율</small>
                <b>{similarRate}%</b>
              </div>
              <div className="kpi-card">
                <small>추천 작품 문의</small>
                <b>{similarInquiry}건</b>
              </div>
            </div>
            {similarRows.length === 0 ? (
              <p className="studio-empty">추천 결과가 아직 없습니다.</p>
            ) : (
              <div className="table-wrap">
                <table className="studio-table">
                  <thead>
                    <tr>
                      <th>순위</th>
                      <th>가장 닮은 작품</th>
                      <th>추천 노출</th>
                      <th>추천 후 관심 등록</th>
                      <th>관심 전환율</th>
                      <th>추천 작품 문의</th>
                    </tr>
                  </thead>
                  <tbody>
                    {similarRows.map((r, i) => {
                      const art = app.artworks.find((a) => a.id === r.artworkId);
                      const artist = art
                        ? app.artists.find((a) => a.id === art.artistId)?.name
                        : null;
                      return (
                        <tr key={`sim-${r.artworkId}`}>
                          <td>{i + 1}</td>
                          <td>
                            <div className="rank-row" style={{ border: 0, padding: 0 }}>
                              {art?.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img className="work-thumb" src={art.imageUrl} alt="" />
                              ) : (
                                <div className="work-thumb" />
                              )}
                              <div>
                                <b>{art?.title ?? r.title}</b>
                                <div className="text-mute" style={{ fontSize: 9 }}>
                                  {artist ?? ""}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>{r.exposureCount}회</td>
                          <td>{r.interestAfter}회</td>
                          <td>
                            <b>
                              {r.interestRate == null ? "—" : `${r.interestRate}%`}
                            </b>
                          </td>
                          <td>{r.inquiryAfter}건</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="studio-section-card">
            <h2>추천</h2>
            <p className="section-sub">RestArt 추천 (가장 닮은 작품과 합치지 않음)</p>
            {(model.recommendationRows ?? []).length === 0 ? (
              <p className="studio-empty">데이터 부족</p>
            ) : (
              <div className="table-wrap">
                <table className="studio-table">
                  <thead>
                    <tr>
                      <th>RestArt 추천 작품</th>
                      <th>노출</th>
                      <th>노출 후 관심 등록</th>
                    </tr>
                  </thead>
                  <tbody>
                    {model.recommendationRows.map((r) => (
                      <tr key={`rec-${r.artworkId}`}>
                        <td>
                          <strong>{r.title}</strong>
                        </td>
                        <td>{r.exposureCount}회</td>
                        <td>{r.interestAfter}회</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="studio-section-card">
            <h2>작품별 감성 응답</h2>
            <p className="section-sub">관람객이 직접 선택한 15감성</p>
            {artworkRows.length === 0 ? (
              <p className="studio-empty">데이터 부족</p>
            ) : (
              artworkRows.map((r) => (
                <div className="metric-line" key={`emo-${r.artworkId}`}>
                  <span>{r.title}</span>
                  <b>
                    {r.topEmotionLabel
                      ? `${r.topEmotionLabel}`
                      : "감성 미선택"}
                  </b>
                </div>
              ))
            )}
          </div>
        </>
      ) : null}
    </Frame>
  );
}
