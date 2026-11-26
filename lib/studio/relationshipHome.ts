/**
 * 고객 인텔리전스 홈 집계 [5k].
 * 숫자는 파사드·관심 분석만. 신규 정의 없음.
 */

import { buildInterestsAnalytics } from "@/lib/leaflet/analytics/interests";
import { isOnOrBeforeContractEnd } from "@/lib/leaflet/contractCutoff";
import { buildExhibitionReport } from "@/lib/leaflet/exhibitionReport";
import type { ExhibitionReportSource } from "@/lib/leaflet/exhibitionReport";
import { listStudioInquiries, type Inquiry } from "@/lib/leaflet/inquiry";
import type { InquiryStatus } from "@/lib/leaflet/inquiryStatus";
import { getInquiryFollowUp } from "@/lib/studio/inquiryFollowUp";
import {
  listStudioExhibitionCustomers,
  type StudioCustomerListItem,
} from "@/lib/studio/studioCustomers";
import type { Artist, Artwork } from "@/lib/types";

export type HomeKpis = {
  newInquiries: number;
  interestAdds: number;
  contactsConfirmed: number;
  photoRecords: number;
  leafletCount: number;
};

export type HomeRecommendedRow = {
  artworkId: string;
  title: string;
  artistName: string | null;
  imageUrl: string | null;
  recommendCount: number;
  interestCount: number;
};

export type HomeInterestRow = {
  artworkId: string;
  title: string;
  artistName: string | null;
  imageUrl: string | null;
  interestCount: number;
  recordCount: number;
};

export type RelationshipSignal = {
  recommendTotal: number;
  /** buildInterestsAnalytics.similarRows 합. 없으면 null → 「추정 불가」 */
  interestAfterRecommend: number | null;
  inquiryAfterRecommend: number | null;
};

export type HomePriorityInquiry = {
  inquiry: Inquiry;
  customerName: string | null;
  customerId: string | null;
  artworkTitle: string | null;
  artworkImageUrl: string | null;
};

export type HomeActivity = {
  title: string;
  detail: string;
  time: string;
  customerId: string | null;
};

function artMeta(
  artworks: Artwork[],
  artists: Artist[],
  artworkId: string,
  titles?: Record<string, string | undefined> | null,
) {
  const a = artworks.find((x) => x.id === artworkId);
  const artist = a ? artists.find((x) => x.id === a.artistId) : null;
  return {
    title: a?.title ?? titles?.[artworkId] ?? artworkId,
    artistName: artist?.name ?? null,
    imageUrl: a?.imageUrl ?? null,
  };
}

/** 선택 전시 문의. contractEndAt이 있으면 createdAt 컷오프 적용 [5m]. */
export function inquiriesForExhibition(
  exhibitionId: string,
  contractEndAt?: string | null,
): Inquiry[] {
  return listStudioInquiries().filter((q) => {
    if (q.exhibitionId !== exhibitionId) return false;
    if (
      contractEndAt &&
      !isOnOrBeforeContractEnd(q.createdAt, contractEndAt)
    ) {
      return false;
    }
    return true;
  });
}

export function buildHomeKpis(
  source: ExhibitionReportSource,
  exhibitionId: string,
  galleryId: string,
  exhibitionIds: string[],
  contractEndAt?: string | null,
): HomeKpis {
  const report = buildExhibitionReport(source);
  const interests = buildInterestsAnalytics(source);
  const qs = inquiriesForExhibition(exhibitionId, contractEndAt);
  const customers = listStudioExhibitionCustomers({
    galleryId,
    exhibitionIds,
    exhibitionId,
    contractEndAt,
  });
  const photoRecords = source.leaflets.reduce(
    (n, l) => n + (l.records?.length ?? 0),
    0,
  );
  return {
    newInquiries: qs.filter((q) => q.status === "신규").length,
    interestAdds: interests.totalInterests,
    contactsConfirmed: customers.length,
    photoRecords,
    leafletCount: report.leaflets.count,
  };
}

/** contactsConfirmed vs report.contactsSecured — 어긋나면 호출측에서 보고 */
export function contactsSecuredFromReport(source: ExhibitionReportSource): number {
  return buildExhibitionReport(source).contactsSecured.count;
}

export function buildTopRecommended(
  source: ExhibitionReportSource,
  artworks: Artwork[],
  artists: Artist[],
  limit = 3,
): HomeRecommendedRow[] {
  const analytics = buildInterestsAnalytics(source);
  return analytics.similarRows
    .slice()
    .sort(
      (a, b) =>
        b.exposureCount - a.exposureCount || a.artworkId.localeCompare(b.artworkId),
    )
    .slice(0, limit)
    .map((row) => {
      const meta = artMeta(artworks, artists, row.artworkId, source.artworkTitles);
      return {
        artworkId: row.artworkId,
        title: meta.title,
        artistName: meta.artistName,
        imageUrl: meta.imageUrl,
        recommendCount: row.exposureCount,
        interestCount: row.interestAfter,
      };
    });
}

export function buildTopInterests(
  source: ExhibitionReportSource,
  artworks: Artwork[],
  artists: Artist[],
  limit = 4,
): HomeInterestRow[] {
  const analytics = buildInterestsAnalytics(source);
  return analytics.artworkRows
    .slice()
    .sort(
      (a, b) =>
        b.interestCount - a.interestCount || a.artworkId.localeCompare(b.artworkId),
    )
    .slice(0, limit)
    .map((row) => {
      const meta = artMeta(artworks, artists, row.artworkId, source.artworkTitles);
      return {
        artworkId: row.artworkId,
        title: meta.title,
        artistName: meta.artistName,
        imageUrl: meta.imageUrl,
        interestCount: row.interestCount,
        recordCount: row.recordCount,
      };
    });
}

export function buildRelationshipSignal(
  source: ExhibitionReportSource,
): RelationshipSignal {
  const analytics = buildInterestsAnalytics(source);
  const rows = analytics.similarRows;
  const recommendTotal = rows.reduce((n, r) => n + r.exposureCount, 0);
  const interestAfterRecommend = rows.reduce((n, r) => n + r.interestAfter, 0);
  const inquiryAfterRecommend = rows.reduce((n, r) => n + r.inquiryAfter, 0);
  return {
    recommendTotal,
    interestAfterRecommend,
    inquiryAfterRecommend,
  };
}

export function buildPriorityInquiries(
  exhibitionId: string,
  artworks: Artwork[],
  customers: StudioCustomerListItem[],
  limit = 4,
  contractEndAt?: string | null,
): HomePriorityInquiry[] {
  const qs = inquiriesForExhibition(exhibitionId, contractEndAt);
  const newQs = qs.filter((q) => q.status === "신규");
  const dueQs = qs.filter((q) => {
    if (q.status === "종료") return false;
    const due = getInquiryFollowUp(q.id).due;
    return Boolean(due);
  });
  const prioritized = [
    ...newQs,
    ...dueQs.filter((q) => !newQs.includes(q)),
  ].slice(0, limit);

  return prioritized.map((inquiry) => {
    const artId = inquiry.inquiredArtworkIds[0];
    const art = artId ? artworks.find((a) => a.id === artId) : null;
    // 문의의 연락처로 고객을 못 찾으면 문의 name만
    let customer: StudioCustomerListItem | null = null;
    for (const c of customers) {
      if (
        (inquiry.contactMethod === "email" &&
          c.emails.some(
            (e) => e.toLowerCase() === inquiry.contactValue.trim().toLowerCase(),
          )) ||
        (inquiry.contactMethod === "phone" &&
          c.phones.some(
            (p) => p.replace(/\D/g, "") === inquiry.contactValue.replace(/\D/g, ""),
          ))
      ) {
        customer = c;
        break;
      }
    }
    return {
      inquiry,
      customerName: customer?.name ?? inquiry.name ?? null,
      customerId: customer?.customerId ?? null,
      artworkTitle: art?.title ?? artId ?? null,
      artworkImageUrl: art?.imageUrl ?? null,
    };
  });
}

export function buildRecentActivity(
  source: ExhibitionReportSource,
  artworks: Artwork[],
  artists: Artist[],
  limit = 4,
): HomeActivity[] {
  const items: HomeActivity[] = [];
  for (const q of source.inquiries) {
    const artId = q.inquiredArtworkIds?.[0];
    const title = artId
      ? artMeta(artworks, artists, artId, source.artworkTitles).title
      : "작품";
    items.push({
      title: `${title} 문의`,
      detail: q.name ?? "",
      time: q.createdAt ?? "",
      customerId: null,
    });
  }
  for (const w of source.interests) {
    const title = artMeta(artworks, artists, w.artworkId, source.artworkTitles).title;
    items.push({
      title: `${title} 관심 등록`,
      detail: "",
      time: w.addedAt,
      customerId: null,
    });
  }
  return items
    .filter((x) => x.time)
    .sort((a, b) => b.time.localeCompare(a.time))
    .slice(0, limit);
}

export function countByInquiryStatus(
  inquiries: Inquiry[],
): Record<InquiryStatus | "전체", number> {
  const base: Record<InquiryStatus | "전체", number> = {
    전체: inquiries.length,
    신규: 0,
    "연락 완료": 0,
    "후속 예정": 0,
    종료: 0,
  };
  for (const q of inquiries) {
    base[q.status] += 1;
  }
  return base;
}
