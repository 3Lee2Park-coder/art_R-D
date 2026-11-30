/**
 * 홈 데모용 목업. 실제 갤러리·전시가 아님.
 * STEP 5t — 날짜 섹션 시연용. /studio 시연 갤러리(g-hannam 등)에 붙이지 않음.
 */

import type { Exhibition, Gallery } from "@/lib/types";

function addDays(today: string, n: number): string {
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() + n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

const HOME_GALLERIES: Gallery[] = [
  {
    id: "g-home-north",
    name: "노스 룸",
    region: "서울",
    initial: "N",
    contractState: "contracted",
    contractStartAt: "2025-01-01",
    contractEndAt: null,
    bio: null,
    address: "서울 성동구",
    contactPhone: null,
    contactEmail: null,
  },
  {
    id: "g-home-south",
    name: "사우스 홀",
    region: "부산",
    initial: "S",
    contractState: "contracted",
    contractStartAt: "2025-01-01",
    contractEndAt: null,
    bio: null,
    address: "부산 해운대구",
    contactPhone: null,
    contactEmail: null,
  },
];

function exhibition(partial: {
  id: string;
  title: string;
  galleryId: string;
  venue: string;
  startDate: string;
  endDate: string;
  posterUrl: string;
}): Exhibition {
  return {
    id: partial.id,
    title: partial.title,
    galleryId: partial.galleryId,
    status: "contracted",
    venue: partial.venue,
    startDate: partial.startDate,
    endDate: partial.endDate,
    posterUrl: partial.posterUrl,
    description: null,
    leafletEnabled: false,
    published: true,
    approvalState: "none",
    ended: false,
    floorPlanUrl: null,
    themeColorName: null,
  };
}

export type HomeFixtures = {
  galleries: Gallery[];
  exhibitions: Exhibition[];
};

export function getHomeFixtures(today: string): HomeFixtures {
  const exhibitions: Exhibition[] = [
    // 예정 2: today+5, today+20
    exhibition({
      id: "ex-home-soon",
      title: "곧 열리는 방",
      galleryId: "g-home-north",
      venue: "노스 룸 1F",
      startDate: addDays(today, 5),
      endDate: addDays(today, 40),
      posterUrl: "/images/posters/pending.svg",
    }),
    exhibition({
      id: "ex-home-later",
      title: "늦은 개막",
      galleryId: "g-home-south",
      venue: "사우스 홀 A",
      startDate: addDays(today, 20),
      endDate: addDays(today, 60),
      posterUrl: "/images/posters/plain.svg",
    }),
    // 마감 임박 2: end today+2, today+9 (시작은 과거)
    exhibition({
      id: "ex-home-closing-near",
      title: "곧 닫히는 빛",
      galleryId: "g-home-north",
      venue: "노스 룸 2F",
      startDate: addDays(today, -30),
      endDate: addDays(today, 2),
      posterUrl: "/images/posters/alley.svg",
    }),
    exhibition({
      id: "ex-home-closing-mid",
      title: "남은 나날",
      galleryId: "g-home-south",
      venue: "사우스 홀 B",
      startDate: addDays(today, -20),
      endDate: addDays(today, 9),
      posterUrl: "/images/posters/tide.svg",
    }),
    // 장기 1: end today+45 (이번 주에도 포함)
    exhibition({
      id: "ex-home-long",
      title: "긴 계절",
      galleryId: "g-home-north",
      venue: "노스 룸 전관",
      startDate: addDays(today, -10),
      endDate: addDays(today, 45),
      posterUrl: "/images/posters/winter.svg",
    }),
  ];

  return {
    galleries: HOME_GALLERIES.map((g) => ({ ...g })),
    exhibitions,
  };
}
