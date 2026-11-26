/**
 * 리포트 「이 전시의 고객·리플릿 세션」 행.
 * 식별 고객 + 익명 리플릿 세션. 익명에는 연락처 없음.
 */

import type { ExhibitionReport } from "@/lib/leaflet/exhibitionReport";
import type { ExhibitionReportSource } from "@/lib/leaflet/exhibitionReport";
import type { GalleryCustomerDetail } from "@/lib/leaflet/customersFromSource";
import type { Artwork } from "@/lib/types";

export type ReportSessionRow = {
  key: string;
  kind: "identified" | "anonymous";
  label: string;
  status: "연락처 확인" | "익명 세션";
  leafletVisit: string;
  interestTitles: string[];
  similarTitles: string[];
  inquiryCount: number;
  newsConsent: string;
};

function titleOf(
  artworks: Artwork[],
  id: string,
  titles?: Record<string, string | undefined>,
) {
  const t = artworks.find((a) => a.id === id)?.title ?? titles?.[id];
  return t && !String(t).startsWith("aw-") ? t : t ?? id;
}

export function buildReportSessionRows(input: {
  report: ExhibitionReport;
  source: ExhibitionReportSource;
  customers: GalleryCustomerDetail[];
  artworks: Artwork[];
}): ReportSessionRow[] {
  const { report, source, customers, artworks } = input;
  const rows: ReportSessionRow[] = [];
  const usedLeafletIds = new Set<string>();

  for (const c of customers) {
    const visits = c.visits.filter((v) => v.exhibitionId === source.exhibitionId);
    for (const v of visits) usedLeafletIds.add(v.leafletId);
    const interests = c.interests
      .filter((i) => i.exhibitionId === source.exhibitionId)
      .map((i) => titleOf(artworks, i.artworkId, source.artworkTitles));
    const similar = c.similarArtworks
      .filter((s) => s.exhibitionId === source.exhibitionId)
      .map((s) => titleOf(artworks, s.artworkId, source.artworkTitles));
    const inquiries = c.inquiries.filter(
      (q) => q.exhibitionId === source.exhibitionId,
    );
    rows.push({
      key: `id-${c.customerId}`,
      kind: "identified",
      label: c.name?.trim() || "이름 없음",
      status: "연락처 확인",
      leafletVisit: visits.length ? `${visits.length}회` : "—",
      interestTitles: [...new Set(interests)],
      similarTitles: [...new Set(similar)],
      inquiryCount: inquiries.length,
      newsConsent:
        c.consentNews == null ? "—" : c.consentNews ? "동의" : "미동의",
    });
  }

  for (const item of report.leaflets.items) {
    if (item.identityKind !== "anonymous") continue;
    if (usedLeafletIds.has(item.id)) continue;
    usedLeafletIds.add(item.id);
    const leaf = source.leaflets.find((l) => l.id === item.id);
    const sim = leaf?.result?.similar?.artworkId;
    const anonInterests = source.interests
      .filter((w) => w.leafletId === item.id)
      .map((w) => titleOf(artworks, w.artworkId, source.artworkTitles));
    rows.push({
      key: `anon-${item.id}`,
      kind: "anonymous",
      label: "익명",
      status: "익명 세션",
      leafletVisit: "1회",
      interestTitles: [...new Set(anonInterests)],
      similarTitles: sim
        ? [titleOf(artworks, sim, source.artworkTitles)]
        : [],
      inquiryCount: 0,
      newsConsent: "—",
    });
  }

  return rows;
}
