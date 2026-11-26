"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ExhibitionReportView } from "@/components/leaflet/ExhibitionReportView";
import { useApp } from "@/components/providers";
import { Frame, PageTitle } from "@/components/ui";
import { buildInterestsAnalytics } from "@/lib/leaflet/analytics/interests";
import {
  buildZonesAnalytics,
  formatZoneDwellSec,
  resolveZonesForExhibition,
} from "@/lib/leaflet/analytics/zones";
import { buildCheckInMetrics } from "@/lib/leaflet/checkInMetrics";
import { buildExhibitionReport } from "@/lib/leaflet/exhibitionReport";
import { readExhibitionReportSource } from "@/lib/leaflet/exhibitionReportSource";
import {
  toExhibitionReportView,
  totalRecordsFromLeaflets,
  type ExhibitionReportViewModel,
} from "@/lib/leaflet/exhibitionReportView";
import {
  canViewExhibitionReport,
  REPORT_ACCESS_DENIED,
} from "@/lib/leaflet/reportAccess";
import { formatPeriod, oneParam } from "@/lib/format";
import { exhibitionStateLabel } from "@/lib/labels";
import { listExhibitionCustomerDetails } from "@/lib/leaflet/galleryCustomers";
import { zonesForExhibition } from "@/lib/studio/exhibitionOps";
import { buildRelationshipSignal } from "@/lib/studio/relationshipHome";
import { buildReportSessionRows, type ReportSessionRow } from "@/lib/studio/reportSessions";

function fmtDwell(sec: number | null, samples: number): string | null {
  if (sec == null || samples <= 0) return null;
  if (sec < 60) return `${Math.round(sec)}초`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return s ? `${m}분 ${s}초` : `${m}분`;
}

export default function GalleryReportPage() {
  const id = oneParam(useParams<{ exhibitionId: string }>().exhibitionId);
  const app = useApp();
  const exhibition = app.exhibitions.find((item) => item.id === id);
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
  const [model, setModel] = useState<ExhibitionReportViewModel | null>(null);
  const [sessions, setSessions] = useState<ReportSessionRow[]>([]);

  useEffect(() => {
    if (!app.ready) return;
    if (!allowed || !app.myGalleryId) {
      setModel(null);
      setSessions([]);
      return;
    }
    const cutoff =
      gallery?.contractState === "ended" ? gallery.contractEndAt : null;
    const source = readExhibitionReportSource(id, undefined, {
      contractEndAt: cutoff,
    });
    const report = buildExhibitionReport(source);
    const checkIn = buildCheckInMetrics(
      source.checkInSessions ?? [],
      id,
      cutoff,
    );
    const zones = resolveZonesForExhibition(
      id,
      zonesForExhibition(app.exhibitionZones, id),
      app.artworks,
    );
    const zoneA = buildZonesAnalytics({
      source,
      zones,
      artworks: app.artworks,
    });
    const zoneDwellLabels: Record<string, string | null> = {};
    for (const z of zoneA.rows) {
      zoneDwellLabels[z.name] = formatZoneDwellSec(z.averageDwellSec);
    }
    const interests = buildInterestsAnalytics(source);
    const signal = buildRelationshipSignal(source);
    const artworkMeta: Record<
      string,
      { averageDwellLabel: string | null; topEmotionLabel: string | null }
    > = {};
    for (const row of interests.artworkRows) {
      artworkMeta[row.artworkId] = {
        averageDwellLabel: fmtDwell(row.averageDwellSec, row.dwellSampleCount),
        topEmotionLabel: row.topEmotionLabel,
      };
    }
    const similarRows = interests.similarRows.map((r) => ({
      artworkId: r.artworkId,
      label: r.title,
      exposureCount: r.exposureCount,
      interestAfter: r.interestAfter,
      interestRate: r.interestRate,
      inquiryAfter: r.inquiryAfter,
    }));
    setModel(
      toExhibitionReportView(report, {
        totalRecords: totalRecordsFromLeaflets(source.leaflets, id),
        checkIn,
        zoneDwellLabels,
        exhibitionArtworkIds: app.artworks
          .filter((a) => a.exhibitionId === id)
          .map((a) => a.id),
        interestAfterRecommend: signal.interestAfterRecommend,
        artworkMeta,
        similarRows,
      }),
    );
    const customers = listExhibitionCustomerDetails({
      galleryId: app.myGalleryId,
      exhibitionIds: [id],
      exhibitionId: id,
      contractEndAt: cutoff,
    });
    setSessions(
      buildReportSessionRows({
        report,
        source,
        customers,
        artworks: app.artworks,
      }),
    );
  }, [
    app.ready,
    allowed,
    id,
    gallery,
    app.exhibitionZones,
    app.artworks,
    app.myGalleryId,
  ]);

  if (!allowed) {
    return (
      <Frame width="utility">
        <PageTitle title="전시 리포트" />
        <p>{REPORT_ACCESS_DENIED}</p>
      </Frame>
    );
  }

  if (!exhibition) {
    return (
      <Frame width="utility">
        <PageTitle title="전시 리포트" />
        <p>{REPORT_ACCESS_DENIED}</p>
      </Frame>
    );
  }

  const status = exhibitionStateLabel(exhibition);

  return (
    <Frame width="utility">
      <PageTitle title={exhibition.title} kicker="전시 리포트" />
      <p className="text-[14px] text-mute">
        {formatPeriod(exhibition.startDate, exhibition.endDate)}
      </p>
      <div className="mt-6">
        {model ? (
          <ExhibitionReportView
            model={model}
            artworks={app.artworks}
            artists={app.artists}
            sessionRows={sessions}
            statusLabel={status}
          />
        ) : null}
      </div>
    </Frame>
  );
}
