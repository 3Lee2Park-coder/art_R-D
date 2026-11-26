/**
 * 전체 고객 「최초 확보 전시」.
 * HTML acquisitionExhibitionForCustomer: 가장 이른 방문 recordedAt
 * (없으면 문의 createdAt)의 전시 제목. 수동만이면 「갤러리 직접 등록」.
 */

import type { GalleryCustomerDetail } from "@/lib/leaflet/customersFromSource";
import type { Exhibition } from "@/lib/types";

export function acquisitionExhibitionLabel(
  detail: GalleryCustomerDetail,
  exhibitions: Exhibition[],
  opts?: { isManual?: boolean },
): string {
  const visitTimes = detail.visits
    .map((v) => ({
      at: v.recordedAt,
      exhibitionId: v.exhibitionId,
      title: v.exhibitionTitle,
    }))
    .filter((v) => v.at);
  const inquiryTimes = detail.inquiries
    .map((q) => ({
      at: q.createdAt,
      exhibitionId: q.exhibitionId,
      title: null as string | null,
    }))
    .filter((q) => q.at);

  const events = [...visitTimes, ...inquiryTimes].sort((a, b) =>
    String(a.at).localeCompare(String(b.at)),
  );
  const first = events[0];
  if (first) {
    const titled =
      first.title ||
      exhibitions.find((e) => e.id === first.exhibitionId)?.title;
    if (titled) return titled;
  }
  if (opts?.isManual || detail.visits.length === 0) {
    return "갤러리 직접 등록";
  }
  return "갤러리 직접 등록";
}
