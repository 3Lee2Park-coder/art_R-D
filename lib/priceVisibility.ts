/** 작품 가격 공개 범위 [5s t213u] */

import type { Role } from "@/lib/types";

/**
 * 비로그인·visitor-guest는 숨김.
 * visitor-member 및 갤러리·운영자 역할은 표시.
 */
export function canViewArtworkPrice(role: Role | null | undefined): boolean {
  if (!role) return false;
  if (role === "visitor-guest") return false;
  return true;
}
