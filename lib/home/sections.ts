/** 홈 섹션 목록 순수 함수 (STEP 5t) */

import {
  canUseLeafletService,
  isContractEnded,
} from "@/lib/leaflet/galleryContract";
import type { Artwork, Exhibition, Gallery } from "@/lib/types";

/** 마감 임박 일수 [가안] */
export const CLOSING_SOON_DAYS = 14;

export type PeriodKey = "upcoming" | "closing" | "week";

export type PeriodCard = {
  key: PeriodKey;
  rows: Exhibition[];
};

export function homeExhibitionHref(id: string): string {
  return `/exhibitions/${id}`;
}

function galleryById(
  galleries: Gallery[],
  galleryId: string | null,
): Gallery | undefined {
  if (!galleryId) return undefined;
  return galleries.find((g) => g.id === galleryId);
}

/** 홈 노출 대상 [가안] */
export function homeBaseExhibitions(
  exhibitions: Exhibition[],
  galleries: Gallery[],
  today: string,
): Exhibition[] {
  return exhibitions.filter((ex) => {
    if (!ex.published) return false;
    if (ex.ended) return false;
    if (ex.endDate < today) return false;
    if (ex.status !== "contracted") return false;
    const gallery = galleryById(galleries, ex.galleryId);
    if (isContractEnded(gallery)) return false;
    return true;
  });
}

export function featuredExhibitions(
  base: Exhibition[],
  galleries: Gallery[],
  today: string,
): Exhibition[] {
  return base
    .filter((ex) => {
      const gallery = galleryById(galleries, ex.galleryId);
      if (!canUseLeafletService(ex, gallery)) return false;
      return ex.startDate <= today && today <= ex.endDate;
    })
    .sort((a, b) => a.endDate.localeCompare(b.endDate) || a.id.localeCompare(b.id))
    .slice(0, 6);
}

export function homeArtworks(
  artworks: Artwork[],
  featured: Exhibition[],
): Artwork[] {
  const ids = new Set(featured.map((ex) => ex.id));
  return artworks
    .filter((a) => a.exhibitionId != null && ids.has(a.exhibitionId))
    .sort(
      (a, b) =>
        b.likeCount - a.likeCount || a.id.localeCompare(b.id),
    )
    .slice(0, 12);
}

export function upcoming(base: Exhibition[], today: string): Exhibition[] {
  return base
    .filter((ex) => ex.startDate > today)
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) || a.id.localeCompare(b.id),
    )
    .slice(0, 3);
}

function dayDiff(from: string, to: string): number {
  const a = Date.parse(`${from}T12:00:00`);
  const b = Date.parse(`${to}T12:00:00`);
  return Math.round((b - a) / 86_400_000);
}

export function closingSoon(
  base: Exhibition[],
  today: string,
  n = CLOSING_SOON_DAYS,
): Exhibition[] {
  return base
    .filter((ex) => {
      if (ex.startDate > today) return false;
      const d = dayDiff(today, ex.endDate);
      return d >= 0 && d <= n;
    })
    .sort(
      (a, b) =>
        a.endDate.localeCompare(b.endDate) || a.id.localeCompare(b.id),
    )
    .slice(0, 3);
}

/** 로컬 주: 월(0)~일(6). today의 월요일·일요일 YYYY-MM-DD */
export function weekBounds(today: string): { monday: string; sunday: string } {
  const d = new Date(`${today}T12:00:00`);
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + mondayOffset);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const iso = (x: Date) => {
    const y = x.getFullYear();
    const m = String(x.getMonth() + 1).padStart(2, "0");
    const dd = String(x.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  };
  return { monday: iso(monday), sunday: iso(sunday) };
}

export function thisWeek(base: Exhibition[], today: string): Exhibition[] {
  const { sunday } = weekBounds(today);
  return base
    .filter(
      (ex) => ex.startDate <= sunday && ex.endDate >= today,
    )
    .sort(
      (a, b) =>
        a.endDate.localeCompare(b.endDate) || a.id.localeCompare(b.id),
    )
    .slice(0, 3);
}

export function periodCards(
  base: Exhibition[],
  today: string,
): PeriodCard[] {
  const cards: PeriodCard[] = [
    { key: "upcoming", rows: upcoming(base, today) },
    { key: "closing", rows: closingSoon(base, today) },
    { key: "week", rows: thisWeek(base, today) },
  ];
  return cards.filter((c) => c.rows.length > 0);
}

/** 「MM.DD 개막」[가안] */
export function upcomingLabel(startDate: string): string {
  const [, m, d] = startDate.split("-");
  return `${m}.${d} 개막`;
}

/** 「D-n」 / 「오늘 마감」[가안] */
export function closingLabel(endDate: string, today: string): string {
  const d = dayDiff(today, endDate);
  if (d <= 0) return "오늘 마감";
  return `D-${d}`;
}
