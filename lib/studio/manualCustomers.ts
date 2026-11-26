/**
 * 갤러리 수동 고객 등록 [5k].
 * customerId = 기존 해시 규칙(이메일 lower·trim / 전화 숫자만).
 * 같은 키면 새 사람을 만들지 않고 기존 id를 반환한다.
 */

import { normalizeContactKey } from "@/lib/leaflet/contactKey";
import { customerIdFromKeys } from "@/lib/leaflet/customersFromSource";
import type { GalleryCustomerDetail } from "@/lib/leaflet/customersFromSource";
import { KEYS, readJSON } from "@/lib/storage";

export type ManualCustomerRecord = {
  customerId: string;
  name: string;
  email: string | null;
  phone: string | null;
  /** 코드 출처. 화면 문구는 HTML에 있을 때만 */
  source: "manual";
  consentContact: boolean;
  consentNews: boolean;
  createdAt: string;
};

export type ManualCustomerInput = {
  name: string;
  email?: string;
  phone?: string;
  memo?: string;
  consentContact: boolean;
  consentNews: boolean;
};

export function listManualCustomers(storage?: Storage): ManualCustomerRecord[] {
  const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return [];
  return readJSON<ManualCustomerRecord[]>(store, KEYS.studioManualCustomers, []);
}

function keysFromContacts(email: string | null, phone: string | null): string[] {
  const keys: string[] = [];
  if (email) {
    const k = normalizeContactKey(email, "email");
    if (k) keys.push(k);
  }
  if (phone) {
    const k = normalizeContactKey(phone, "phone");
    if (k) keys.push(k);
  }
  return keys;
}

export function validateManualCustomerInput(
  input: ManualCustomerInput,
): string | null {
  if (!input.name.trim()) return "고객 이름을 입력해 주세요.";
  const email = input.email?.trim() || "";
  const phone = input.phone?.trim() || "";
  if (!email && !phone) {
    return "이메일 또는 전화번호 중 하나를 입력해 주세요.";
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "이메일 형식을 확인해 주세요.";
  }
  if (phone && !/^[0-9+()\-\s]{8,20}$/.test(phone)) {
    return "전화번호 형식을 확인해 주세요.";
  }
  return null;
}

export type RegisterManualCustomerResult =
  | { ok: true; customerId: string; created: boolean }
  | { ok: false; error: string };

/** 동일 연락처 키면 병합(기존 id 반환). 새 레코드만 저장한다. */
export function registerManualCustomer(
  input: ManualCustomerInput,
  storage?: Storage,
): RegisterManualCustomerResult {
  const error = validateManualCustomerInput(input);
  if (error) return { ok: false, error };

  const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return { ok: false, error: "저장소를 사용할 수 없습니다." };

  const email = input.email?.trim() || null;
  const phone = input.phone?.trim() || null;
  const keys = keysFromContacts(email, phone);
  if (keys.length === 0) {
    return { ok: false, error: "이메일 또는 전화번호 중 하나를 입력해 주세요." };
  }
  const customerId = customerIdFromKeys(keys);
  const existing = listManualCustomers(store);
  const hit = existing.find((c) => c.customerId === customerId);
  if (hit) {
    return { ok: true, customerId, created: false };
  }

  const record: ManualCustomerRecord = {
    customerId,
    name: input.name.trim(),
    email,
    phone,
    source: "manual",
    consentContact: Boolean(input.consentContact),
    consentNews: Boolean(input.consentNews),
    createdAt: new Date().toISOString(),
  };
  store.setItem(
    KEYS.studioManualCustomers,
    JSON.stringify([record, ...existing]),
  );
  return { ok: true, customerId, created: true };
}

export function manualToGalleryDetail(
  record: ManualCustomerRecord,
): GalleryCustomerDetail {
  return {
    customerId: record.customerId,
    name: record.name,
    displayKind: "identified",
    storedIdentityKinds: ["identified"],
    emails: record.email ? [record.email] : [],
    phones: record.phone ? [record.phone] : [],
    consentContact: record.consentContact,
    consentNews: record.consentNews,
    visits: [],
    interests: [],
    inquiries: [],
    recommendations: [],
    similarArtworks: [],
    exhibitionIds: [],
  };
}

export function isManualCustomerId(
  customerId: string,
  storage?: Storage,
): boolean {
  return listManualCustomers(storage).some((c) => c.customerId === customerId);
}
