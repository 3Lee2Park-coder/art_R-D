/** 갤러리 로컬 내부 메모. 고객 화면에는 노출하지 않는다. 키는 customerId. */

import { KEYS, readJSON } from "@/lib/storage";

export type CustomerMemoMap = Record<string, string>;

export function readCustomerMemos(storage?: Storage): CustomerMemoMap {
  const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return {};
  return readJSON<CustomerMemoMap>(store, KEYS.studioCustomerMemos, {});
}

export function getCustomerMemo(customerId: string, storage?: Storage): string {
  return readCustomerMemos(storage)[customerId] ?? "";
}

export function setCustomerMemo(
  customerId: string,
  memo: string,
  storage?: Storage,
): void {
  const store = storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return;
  const next = { ...readCustomerMemos(store) };
  const trimmed = memo.trim();
  if (trimmed) next[customerId] = trimmed;
  else delete next[customerId];
  store.setItem(KEYS.studioCustomerMemos, JSON.stringify(next));
}
