"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/providers";
import { Frame, PageTitle } from "@/components/ui";
import {
  buildZonesAnalytics,
  resolveZonesForExhibition,
  type ZoneAnalyticsRow,
  type ZonesAnalytics,
} from "@/lib/leaflet/analytics/zones";
import { readExhibitionReportSource } from "@/lib/leaflet/exhibitionReportSource";
import {
  canViewExhibitionReport,
  REPORT_ACCESS_DENIED,
} from "@/lib/leaflet/reportAccess";
import { oneParam } from "@/lib/format";
import { zonesForExhibition } from "@/lib/studio/exhibitionOps";

function fmtDwell(sec: number | null): string {
  if (sec == null) return "추정 불가";
  if (sec < 60) return `${Math.round(sec)}초`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return s ? `${m}분 ${s}초` : `${m}분`;
}

export default function SpacesPage() {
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
  const [model, setModel] = useState<ZonesAnalytics | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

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
    const zones = resolveZonesForExhibition(
      id,
      zonesForExhibition(app.exhibitionZones, id),
      app.artworks,
    );
    const next = buildZonesAnalytics({
      source,
      zones,
      artworks: app.artworks,
    });
    setModel(next);
    setSelectedZoneId((prev) => prev ?? next.rows[0]?.zoneId ?? null);
  }, [
    app.ready,
    allowed,
    id,
    gallery?.contractState,
    gallery?.contractEndAt,
    app.exhibitionZones,
    app.artworks,
  ]);

  if (!allowed || !exhibition) {
    return (
      <Frame width="utility">
        <PageTitle title="구역별 반응" />
        <p>{REPORT_ACCESS_DENIED}</p>
      </Frame>
    );
  }

  const selected: ZoneAnalyticsRow | null =
    model?.rows.find((z) => z.zoneId === selectedZoneId) ??
    model?.rows[0] ??
    null;

  return (
    <Frame width="utility">
      <div className="page-headline">
        <h1>구역별 반응</h1>
        <p className="lead">
          벽면을 기준으로 구분한 Zone별 작품 구성, 관람 반응, 촬영 순서 기반 이동
          패턴을 비교합니다.
        </p>
      </div>

      {!model || model.empty ? (
        <p className="mt-6 text-[14px] text-mute">데이터 부족</p>
      ) : (
        <>
          <div className="section-grid">
            <div className="studio-section-card">
              <h2>전시 구역 비교 맵</h2>
              <p className="section-sub">구역을 선택해 벽면·작품 구성 확인</p>
              <div className="heatmap-grid">
                {model.rows.map((z) => (
                  <button
                    key={z.zoneId}
                    type="button"
                    className={`heat-zone${selected?.zoneId === z.zoneId ? " active" : ""}`}
                    onClick={() => setSelectedZoneId(z.zoneId)}
                  >
                    <strong>{z.name}</strong>
                    <span>
                      작품 {z.artworkCount}점 · 기록 {z.recordCount}회
                    </span>
                    <small>참여 세션 {z.participatingSessions}개</small>
                    <small>
                      벽면 점유{" "}
                      {z.occupancyPct != null ? `${z.occupancyPct}%` : "—"}
                    </small>
                  </button>
                ))}
              </div>
            </div>

            <div className="studio-section-card">
              <h2>{selected ? `${selected.name} 상세` : "구역 데이터 없음"}</h2>
              <p className="section-sub">벽면·배치·관람 데이터</p>
              {selected ? (
                <>
                  <div
                    className="kpi-grid"
                    style={{ gridTemplateColumns: "1fr 1fr" }}
                  >
                    <div className="kpi-card">
                      <small>작품 기록</small>
                      <b>{selected.recordCount}회</b>
                    </div>
                    <div className="kpi-card">
                      <small>참여 세션</small>
                      <b>{selected.participatingSessions}개</b>
                    </div>
                    <div className="kpi-card">
                      <small>누적 체류 추정</small>
                      <b>{fmtDwell(selected.totalDwellSec)}</b>
                    </div>
                    <div className="kpi-card">
                      <small>평균 작품 감상</small>
                      <b>{fmtDwell(selected.averageDwellSec)}</b>
                    </div>
                  </div>
                  <div className="metric-line">
                    <span>전시 작품 수</span>
                    <b>{selected.artworkCount}점</b>
                  </div>
                  <div className="metric-line">
                    <span>벽면 가로 길이</span>
                    <b>
                      {selected.wallLengthM != null
                        ? `${selected.wallLengthM.toFixed(1)}m`
                        : "미등록"}
                    </b>
                  </div>
                  <div className="metric-line">
                    <span>작품+간격 점유 폭</span>
                    <b>
                      {selected.occupiedWidthM != null
                        ? `${selected.occupiedWidthM.toFixed(1)}m`
                        : "미등록"}
                    </b>
                  </div>
                  <div className="metric-line">
                    <span>벽면 점유율</span>
                    <b>
                      {selected.occupancyPct != null
                        ? `${selected.occupancyPct}%`
                        : "—"}
                    </b>
                  </div>
                  <div className="metric-line">
                    <span>대표 감성</span>
                    <b>{selected.topEmotionLabel ?? "—"}</b>
                  </div>
                </>
              ) : (
                <div className="studio-empty">이 전시에는 아직 구역 데이터가 없습니다.</div>
              )}
            </div>
          </div>

          <div className="studio-section-card">
            <h2>구역별 배치 및 관람 성과 비교</h2>
            <p className="section-sub">벽면 점유율 · 작품 구성 · 참여 · 체류</p>
            <div className="table-wrap">
              <table className="studio-table">
                <thead>
                  <tr>
                    <th>구역</th>
                    <th>벽면 길이</th>
                    <th>작품+간격 점유 폭</th>
                    <th>벽면 점유율</th>
                    <th>작품 수</th>
                    <th>작품 기록</th>
                    <th>참여 세션</th>
                    <th>평균 작품 감상</th>
                    <th>대표 감성</th>
                  </tr>
                </thead>
                <tbody>
                  {model.rows.map((z) => (
                    <tr
                      key={z.zoneId}
                      className="clickable"
                      onClick={() => setSelectedZoneId(z.zoneId)}
                    >
                      <td>
                        <strong>{z.name}</strong>
                      </td>
                      <td>
                        {z.wallLengthM != null
                          ? `${z.wallLengthM.toFixed(1)}m`
                          : "—"}
                      </td>
                      <td>
                        {z.occupiedWidthM != null
                          ? `${z.occupiedWidthM.toFixed(1)}m`
                          : "—"}
                      </td>
                      <td>
                        {z.occupancyPct != null ? `${z.occupancyPct}%` : "—"}
                      </td>
                      <td>{z.artworkCount}점</td>
                      <td>{z.recordCount}회</td>
                      <td>{z.participatingSessions}개</td>
                      <td>
                        <b>{fmtDwell(z.averageDwellSec)}</b>
                      </td>
                      <td>{z.topEmotionLabel ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="studio-section-card">
            <h2>촬영 순서 기반 관람 흐름</h2>
            <p className="section-sub">연속 촬영 기록에서 구역이 바뀐 전환 횟수</p>
            {model.transitions.length === 0 ? (
              <p className="studio-empty">데이터 부족</p>
            ) : (
              <div className="rank-list">
                {model.transitions.slice(0, 6).map((t, i) => (
                  <div className="rank-row" key={t.route}>
                    <div className="mini-avatar">{i + 1}</div>
                    <div style={{ flex: 1 }}>
                      <b>{t.route}</b>
                      <div className="text-mute" style={{ fontSize: 10 }}>
                        연속된 촬영 기록의 Zone 전환
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <b>{t.count}회</b>
                      <div className="text-mute" style={{ fontSize: 10 }}>
                        {t.sharePct}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </Frame>
  );
}
