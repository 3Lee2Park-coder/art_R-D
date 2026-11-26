"use client";

import Link from "next/link";
import { HourlyBarChart } from "@/components/studio/charts/HourlyBarChart";
import { MiniBars } from "@/components/studio/charts/MiniBars";
import { VisitLineChart } from "@/components/studio/charts/VisitLineChart";
import {
  EMPTY_ARTWORK_ROWS,
  EMPTY_INESTIMABLE,
  EMPTY_INSUFFICIENT,
  type ExhibitionReportViewModel,
} from "@/lib/leaflet/exhibitionReportView";
import type { ReportSessionRow } from "@/lib/studio/reportSessions";
import type { Artwork, Artist } from "@/lib/types";

function KpiGrid({ items }: { items: ExhibitionReportViewModel["kpis"] }) {
  return (
    <div className="kpi-grid">
      {items.map((kpi) => (
        <div key={kpi.label} className="kpi-card">
          <small>{kpi.label}</small>
          <b>
            {kpi.value === null ? (
              <span style={{ fontSize: 14, fontWeight: 500 }}>{EMPTY_INESTIMABLE}</span>
            ) : (
              `${kpi.value}${kpi.unit}`
            )}
          </b>
        </div>
      ))}
    </div>
  );
}

function WorkCell({
  artworkId,
  label,
  artworks,
  artists,
}: {
  artworkId: string;
  label: string;
  artworks: Artwork[];
  artists: Artist[];
}) {
  const art = artworks.find((a) => a.id === artworkId);
  const artist = art
    ? artists.find((x) => x.id === art.artistId)?.name ?? ""
    : "";
  return (
    <div className="rank-row" style={{ border: 0, padding: 0 }}>
      {art?.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="work-thumb" src={art.imageUrl} alt="" />
      ) : (
        <div className="work-thumb" />
      )}
      <div>
        <b>{art?.title ?? label}</b>
        <div className="text-mute" style={{ fontSize: 9 }}>
          {artist}
        </div>
      </div>
    </div>
  );
}

export function ExhibitionReportView({
  model,
  artworks = [],
  artists = [],
  sessionRows = [],
  statusLabel,
}: {
  model: ExhibitionReportViewModel;
  artworks?: Artwork[];
  artists?: Artist[];
  sessionRows?: ReportSessionRow[];
  statusLabel?: string;
}) {
  const styleBars = model.styles.map((s) => ({
    label: s.label,
    value: s.pct,
    pct: s.pct,
  }));
  const funnelBars = model.funnel.map((s) => ({
    label: s.label,
    value: s.value ?? 0,
    pct: s.pct,
  }));
  const interestRate =
    model.similarPerformance.totalExposure > 0 &&
    model.similarPerformance.interestAfterRecommend != null
      ? Math.round(
          (model.similarPerformance.interestAfterRecommend /
            model.similarPerformance.totalExposure) *
            100,
        )
      : null;

  return (
    <div className="flex flex-col gap-6">
      {statusLabel ? (
        <p className="m-0">
          <span className="badge">{statusLabel}</span>
        </p>
      ) : null}

      <section>
        <KpiGrid items={model.kpis} />
      </section>

      <div className="section-grid">
        <div className="studio-section-card">
          <h2>날짜별 전시 방문 추이</h2>
          <p className="section-sub">고유 QR 체크인 세션 · 날짜별</p>
          {model.visitTrendEmpty ? (
            <div className="studio-empty">{model.visitTrendEmpty}</div>
          ) : (
            <VisitLineChart points={model.visitTrend} />
          )}
        </div>
        <div className="studio-section-card">
          <h2>시간대별 전시 방문 추이</h2>
          <p className="section-sub">고유 QR 체크인 세션 · 2시간 단위</p>
          {model.hourlyTrendEmpty ? (
            <div className="studio-empty">{model.hourlyTrendEmpty}</div>
          ) : (
            <HourlyBarChart points={model.hourlyTrend} />
          )}
        </div>
      </div>

      <div className="section-grid">
        <div className="studio-section-card">
          <h2>관람 참여 퍼널</h2>
          <p className="section-sub">동일한 전시·기간 기준</p>
          <MiniBars rows={funnelBars} mode="absolute" />
        </div>
        <div className="studio-section-card">
          <h2>관람 스타일 분포</h2>
          <p className="section-sub">리플릿 기준 v1 · 실험 지표</p>
          <MiniBars rows={styleBars} mode="percent" />
        </div>
      </div>

      <div className="studio-section-card">
        <h2>작품별 관람·관심 데이터</h2>
        <p className="section-sub">촬영 기록 · 관심 등록 · 문의 · 체류 시간</p>
        {model.artworkRows.length === 0 ? (
          <p className="studio-empty">{EMPTY_ARTWORK_ROWS}</p>
        ) : (
          <div className="table-wrap">
            <table className="studio-table">
              <thead>
                <tr>
                  <th>작품</th>
                  <th>촬영 기록</th>
                  <th>관심 등록</th>
                  <th>문의</th>
                  <th>평균 체류 추정</th>
                  <th>대표 감성</th>
                </tr>
              </thead>
              <tbody>
                {model.artworkRows.map((row) => (
                  <tr key={row.artworkId}>
                    <td>
                      <WorkCell
                        artworkId={row.artworkId}
                        label={row.label}
                        artworks={artworks}
                        artists={artists}
                      />
                    </td>
                    <td>{row.recordCount}</td>
                    <td>{row.interestCount}</td>
                    <td>{row.inquiryCount}</td>
                    <td>{row.averageDwellLabel ?? EMPTY_INESTIMABLE}</td>
                    <td>{row.topEmotionLabel ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="studio-section-card">
        <h2>가장 닮은 작품 추천 성과</h2>
        <p className="section-sub">리플릿에 실제 노출된 추천 작품 기준</p>
        <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0,1fr))" }}>
          <div className="kpi-card">
            <small>추천 노출</small>
            <b>{model.similarPerformance.totalExposure}회</b>
          </div>
          <div className="kpi-card">
            <small>추천→관심 등록</small>
            <b>
              {interestRate == null ? EMPTY_INESTIMABLE : `${interestRate}%`}
            </b>
          </div>
          <div className="kpi-card">
            <small>추천 작품 문의</small>
            <b>{model.similarPerformance.inquiryAfter}건</b>
          </div>
        </div>
        {model.similarPerformance.rows.length === 0 ? (
          <p className="studio-empty">{EMPTY_INSUFFICIENT}</p>
        ) : (
          <div className="table-wrap">
            <table className="studio-table">
              <thead>
                <tr>
                  <th>순위</th>
                  <th>가장 닮은 작품</th>
                  <th>추천 노출</th>
                  <th>관심 등록</th>
                  <th>관심 전환율</th>
                  <th>문의</th>
                </tr>
              </thead>
              <tbody>
                {model.similarPerformance.rows.map((row, i) => (
                  <tr key={row.artworkId}>
                    <td>{i + 1}</td>
                    <td>
                      <WorkCell
                        artworkId={row.artworkId}
                        label={row.label}
                        artworks={artworks}
                        artists={artists}
                      />
                    </td>
                    <td>{row.exposureCount}회</td>
                    <td>{row.interestAfter}회</td>
                    <td>
                      <b>
                        {row.interestRate == null ? "—" : `${row.interestRate}%`}
                      </b>
                    </td>
                    <td>{row.inquiryAfter}건</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="studio-section-card">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2>이 전시의 고객·리플릿 세션</h2>
            <p className="section-sub">
              식별 {model.visitors.identified} · 익명 {model.visitors.anonymous}
            </p>
          </div>
          <Link
            href={`/studio/exhibitions/${model.exhibitionId}/customers`}
            className="btn btn-secondary"
          >
            이 전시 고객 보기
          </Link>
        </div>
        <div className="table-wrap">
          <table className="studio-table">
            <thead>
              <tr>
                <th>고객/세션</th>
                <th>상태</th>
                <th>리플릿 방문</th>
                <th>관심 작품</th>
                <th>가장 닮은 작품</th>
                <th>문의</th>
                <th>소식 수신</th>
              </tr>
            </thead>
            <tbody>
              {sessionRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="studio-empty">
                    세션이 없습니다.
                  </td>
                </tr>
              ) : (
                sessionRows.map((row) => (
                  <tr key={row.key}>
                    <td>
                      <b>{row.label}</b>
                    </td>
                    <td>
                      <span className="badge">{row.status}</span>
                    </td>
                    <td>{row.leafletVisit}</td>
                    <td>{row.interestTitles.join(", ") || "—"}</td>
                    <td>{row.similarTitles.join(", ") || "—"}</td>
                    <td>{row.inquiryCount}건</td>
                    <td>{row.newsConsent}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
