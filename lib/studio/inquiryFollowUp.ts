/** 문의 다음 연락일·처리 메모. 로컬만. Inquiry 본체 status와 분리. */

import { KEYS, readJSON } from "@/lib/storage";

export type InquiryFollowUp = {
  due: string;
  note: string;
};

export type InquiryFollowUpMap = Record<string, InquiryFollowUp>;

export function readInquiryFollowUps(storage?: Storage): InquiryFollowUpMap {
  const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return {};
  return readJSON<InquiryFollowUpMap>(store, KEYS.studioInquiryFollowUps, {});
}

export function getInquiryFollowUp(
  inquiryId: string,
  storage?: Storage,
): InquiryFollowUp {
  return readInquiryFollowUps(storage)[inquiryId] ?? { due: "", note: "" };
}

export function setInquiryFollowUp(
  inquiryId: string,
  patch: Partial<InquiryFollowUp>,
  storage?: Storage,
): InquiryFollowUp {
  const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
  const prev = getInquiryFollowUp(inquiryId, store ?? undefined);
  const next: InquiryFollowUp = {
    due: patch.due !== undefined ? patch.due : prev.due,
    note: patch.note !== undefined ? patch.note : prev.note,
  };
  if (!store) return next;
  const map = { ...readInquiryFollowUps(store), [inquiryId]: next };
  store.setItem(KEYS.studioInquiryFollowUps, JSON.stringify(map));
  return next;
}
