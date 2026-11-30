/** 홈 전시 상태 · 저장 액션 (STEP 5t) */

import type { Leaflet, Role } from "@/lib/types";

export type HomeExhibitionStatus = "none" | "wanted" | "visited";

export type WantedAction = "login" | "toggle";

/**
 * visited > wanted > none.
 * visited: 이 기기에 해당 전시 id 리플릿이 있음 (wantedIds에 있어도 visited).
 */
export function exhibitionStatus(
  id: string,
  wantedIds: string[],
  leaflets: Pick<Leaflet, "exhibitionId">[],
): HomeExhibitionStatus {
  const visited = leaflets.some((item) => item.exhibitionId === id);
  if (visited) return "visited";
  if (wantedIds.includes(id)) return "wanted";
  return "none";
}

/** 비로그인(visitor-guest)만 로그인으로 보냄. 그 외 역할은 토글. */
export function wantedAction(role: Role | null | undefined): WantedAction {
  if (role === "visitor-guest") return "login";
  return "toggle";
}
