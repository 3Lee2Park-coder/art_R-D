/**
 * 스튜디오 고객 목록: 파사드 + 수동 등록 병합.
 * 익명 제외·식별만. 수동은 galleryContact로 집계.
 */

import type {
  GalleryCustomerDetail,
  GalleryCustomerListItem,
} from "@/lib/leaflet/customersFromSource";
import {
  getGalleryCustomer,
  listExhibitionCustomerDetails,
  listExhibitionCustomers,
  listGalleryCustomerDetails,
  listGalleryCustomers,
  type LoadGalleryCustomersInput,
} from "@/lib/leaflet/galleryCustomers";
import {
  isManualCustomerId,
  listManualCustomers,
  manualToGalleryDetail,
} from "@/lib/studio/manualCustomers";

export type StudioCustomerKind = "visit" | "manual";

export type StudioCustomerListItem = GalleryCustomerListItem & {
  emails: string[];
  phones: string[];
  consentNews: boolean | null;
  kind: StudioCustomerKind;
  /** 방문 연결 전시 (수동만이면 빈 배열) */
  visitExhibitionIds: string[];
  visitCount: number;
};

function toStudioItem(
  detail: GalleryCustomerDetail,
  kind: StudioCustomerKind,
): StudioCustomerListItem {
  const lastVisitAt =
    detail.visits.map((v) => v.recordedAt).filter(Boolean).sort().at(-1) ??
    detail.inquiries.map((i) => i.createdAt).filter(Boolean).sort().at(-1) ??
    null;
  return {
    customerId: detail.customerId,
    name: detail.name,
    displayKind: "identified",
    lastVisitAt,
    exhibitionIds: detail.exhibitionIds,
    hasInquiry: detail.inquiries.length > 0,
    emails: detail.emails,
    phones: detail.phones,
    consentNews: detail.consentNews,
    kind,
    visitExhibitionIds: [
      ...new Set(detail.visits.map((v) => v.exhibitionId).filter(Boolean)),
    ],
    visitCount: detail.visits.length,
  };
}

function mergeManualDetails(
  fromFacade: GalleryCustomerDetail[],
  storage?: Storage,
): GalleryCustomerDetail[] {
  const map = new Map(fromFacade.map((c) => [c.customerId, c]));
  for (const m of listManualCustomers(storage)) {
    if (map.has(m.customerId)) continue;
    map.set(m.customerId, manualToGalleryDetail(m));
  }
  return [...map.values()];
}

export function listStudioGalleryCustomers(
  input: LoadGalleryCustomersInput,
): StudioCustomerListItem[] {
  const details = mergeManualDetails(listGalleryCustomerDetails(input), input.storage as Storage | undefined);
  const manuals = new Set(
    listManualCustomers(input.storage as Storage | undefined).map((m) => m.customerId),
  );
  return details.map((d) =>
    toStudioItem(d, manuals.has(d.customerId) ? "manual" : "visit"),
  );
}

/** 전체 고객 상세(수동 포함). CSV·드로어용. */
export function listStudioGalleryCustomerDetails(
  input: LoadGalleryCustomersInput,
): GalleryCustomerDetail[] {
  return mergeManualDetails(
    listGalleryCustomerDetails(input),
    input.storage as Storage | undefined,
  );
}

export function getStudioGalleryCustomer(
  input: LoadGalleryCustomersInput & { customerId: string },
): GalleryCustomerDetail | null {
  const fromFacade = getGalleryCustomer(input);
  if (fromFacade) return fromFacade;
  const manual = listManualCustomers(input.storage as Storage | undefined).find(
    (m) => m.customerId === input.customerId,
  );
  return manual ? manualToGalleryDetail(manual) : null;
}

export function listStudioExhibitionCustomers(
  input: LoadGalleryCustomersInput & { exhibitionId: string },
): StudioCustomerListItem[] {
  const details = listExhibitionCustomerDetails(input);
  const manuals = new Set(
    listManualCustomers(input.storage as Storage | undefined).map((m) => m.customerId),
  );
  return details.map((d) =>
    toStudioItem(d, manuals.has(d.customerId) ? "manual" : "visit"),
  );
}

export function studioCustomerKind(
  customerId: string,
  storage?: Storage,
): StudioCustomerKind {
  return isManualCustomerId(customerId, storage) ? "manual" : "visit";
}

/** 테스트·집계 헬퍼: 파사드 행 수 (수동 병합 전) */
export function facadeGalleryCustomerCount(input: LoadGalleryCustomersInput): number {
  return listGalleryCustomers(input).length;
}

export function facadeExhibitionCustomerCount(
  input: LoadGalleryCustomersInput & { exhibitionId: string },
): number {
  return listExhibitionCustomers(input).length;
}
