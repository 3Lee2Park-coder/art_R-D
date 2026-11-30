import { describe, expect, it } from "vitest";
import {
  closingLabel,
  closingSoon,
  featuredExhibitions,
  homeArtworks,
  homeBaseExhibitions,
  homeExhibitionHref,
  periodCards,
  thisWeek,
  upcoming,
  upcomingLabel,
  weekBounds,
} from "@/lib/home/sections";
import { getHomeFixtures } from "@/lib/mock/homeFixtures";
import type { Artwork, Exhibition, Gallery } from "@/lib/types";

const TODAY = "2026-12-01"; // 화요일

function gallery(
  id: string,
  contractState: Gallery["contractState"] = "contracted",
): Gallery {
  return {
    id,
    name: id,
    region: "서울",
    initial: "G",
    contractState,
    contractStartAt: "2025-01-01",
    contractEndAt: contractState === "ended" ? "2026-01-01" : null,
    bio: null,
    address: null,
    contactPhone: null,
    contactEmail: null,
  };
}

function ex(
  partial: Partial<Exhibition> & Pick<Exhibition, "id" | "startDate" | "endDate">,
): Exhibition {
  return {
    title: partial.title ?? partial.id,
    galleryId: partial.galleryId ?? "g1",
    status: partial.status ?? "contracted",
    venue: partial.venue ?? "venue",
    posterUrl: partial.posterUrl ?? "/images/posters/plain.svg",
    description: null,
    leafletEnabled: partial.leafletEnabled ?? false,
    published: partial.published ?? true,
    approvalState: "none",
    ended: partial.ended ?? false,
    floorPlanUrl: null,
    themeColorName: null,
    ...partial,
  };
}

const G1 = gallery("g1");
const G_ENDED = gallery("g-ended", "ended");

describe("homeBaseExhibitions [5t]", () => {
  it("ended / endDate 과거 / unpublished / 미계약 / 계약종료 갤러리 제외", () => {
    const list = [
      ex({ id: "ok", startDate: "2026-11-01", endDate: "2026-12-20" }),
      ex({ id: "ended-flag", startDate: "2026-11-01", endDate: "2026-12-20", ended: true }),
      ex({ id: "past", startDate: "2026-10-01", endDate: "2026-11-30" }),
      ex({ id: "draft", startDate: "2026-11-01", endDate: "2026-12-20", published: false }),
      ex({
        id: "uncon",
        startDate: "2026-11-01",
        endDate: "2026-12-20",
        status: "uncontracted",
      }),
      ex({
        id: "ended-gal",
        galleryId: "g-ended",
        startDate: "2026-11-01",
        endDate: "2026-12-20",
      }),
    ];
    const base = homeBaseExhibitions(list, [G1, G_ENDED], TODAY);
    expect(base.map((e) => e.id)).toEqual(["ok"]);
  });
});

describe("featuredExhibitions [5t]", () => {
  it("leafletEnabled false·미래 시작 제외, endDate 오름차순, 최대 6", () => {
    const base = [
      ex({
        id: "f-late",
        startDate: "2026-11-01",
        endDate: "2026-12-20",
        leafletEnabled: true,
      }),
      ex({
        id: "f-early",
        startDate: "2026-11-01",
        endDate: "2026-12-10",
        leafletEnabled: true,
      }),
      ex({
        id: "no-leaf",
        startDate: "2026-11-01",
        endDate: "2026-12-05",
        leafletEnabled: false,
      }),
      ex({
        id: "future",
        startDate: "2026-12-10",
        endDate: "2026-12-30",
        leafletEnabled: true,
      }),
    ];
    const featured = featuredExhibitions(base, [G1], TODAY);
    expect(featured.map((e) => e.id)).toEqual(["f-early", "f-late"]);
  });
});

describe("upcoming / closingSoon / labels [5t]", () => {
  it("upcoming: today 시작 제외, today+1 포함", () => {
    const base = [
      ex({ id: "today-start", startDate: TODAY, endDate: "2026-12-20" }),
      ex({ id: "tomorrow", startDate: "2026-12-02", endDate: "2026-12-20" }),
    ];
    expect(upcoming(base, TODAY).map((e) => e.id)).toEqual(["tomorrow"]);
  });

  it("closingSoon: 오늘·+14 포함, +15·시작 전 제외", () => {
    const base = [
      ex({ id: "today-end", startDate: "2026-11-01", endDate: TODAY }),
      ex({ id: "d14", startDate: "2026-11-01", endDate: "2026-12-15" }),
      ex({ id: "d15", startDate: "2026-11-01", endDate: "2026-12-16" }),
      ex({ id: "not-started", startDate: "2026-12-05", endDate: "2026-12-10" }),
    ];
    expect(closingSoon(base, TODAY).map((e) => e.id)).toEqual([
      "today-end",
      "d14",
    ]);
  });

  it("labels", () => {
    expect(upcomingLabel("2026-12-05")).toBe("12.05 개막");
    expect(closingLabel(TODAY, TODAY)).toBe("오늘 마감");
    expect(closingLabel("2026-12-04", TODAY)).toBe("D-3");
  });
});

describe("thisWeek [5t]", () => {
  it("2026-12-01(화): 일요일 시작 포함, 12-07 시작 제외, 어제 종료 제외", () => {
    const base = [
      ex({ id: "sun-start", startDate: "2026-12-06", endDate: "2026-12-20" }),
      ex({ id: "next-mon", startDate: "2026-12-07", endDate: "2026-12-20" }),
      ex({ id: "ended-yest", startDate: "2026-11-01", endDate: "2026-11-30" }),
      ex({ id: "ongoing", startDate: "2026-11-01", endDate: "2026-12-20" }),
    ];
    // endDate 오름차순, 같으면 id
    expect(thisWeek(base, TODAY).map((e) => e.id)).toEqual([
      "ongoing",
      "sun-start",
    ]);
  });

  it("주 경계: 월요일·일요일 today", () => {
    expect(weekBounds("2026-11-30")).toEqual({
      monday: "2026-11-30",
      sunday: "2026-12-06",
    });
    expect(weekBounds("2026-12-06")).toEqual({
      monday: "2026-11-30",
      sunday: "2026-12-06",
    });
  });
});

describe("periodCards / homeArtworks / href [5t]", () => {
  it("periodCards 순서·빈 카드 제외·줄 최대 3", () => {
    const base = [
      ex({ id: "u1", startDate: "2026-12-05", endDate: "2026-12-30" }),
      ex({ id: "u2", startDate: "2026-12-06", endDate: "2026-12-30" }),
      ex({ id: "u3", startDate: "2026-12-07", endDate: "2026-12-30" }),
      ex({ id: "u4", startDate: "2026-12-08", endDate: "2026-12-30" }),
      ex({ id: "c1", startDate: "2026-11-01", endDate: "2026-12-03" }),
    ];
    const cards = periodCards(base, TODAY);
    expect(cards.map((c) => c.key)).toEqual(["upcoming", "closing", "week"]);
    expect(cards.find((c) => c.key === "upcoming")!.rows).toHaveLength(3);
  });

  it("셋 다 비면 빈 배열", () => {
    expect(periodCards([], TODAY)).toEqual([]);
  });

  it("homeArtworks: H-2 전시만, likeCount 내림차순, 최대 12", () => {
    const featured = [
      ex({
        id: "ex-a",
        startDate: "2026-11-01",
        endDate: "2026-12-20",
        leafletEnabled: true,
      }),
    ];
    const artworks: Artwork[] = Array.from({ length: 14 }, (_, i) => ({
      id: `aw-${String(i).padStart(2, "0")}`,
      title: `w${i}`,
      artistId: "ar",
      exhibitionId: i < 13 ? "ex-a" : "ex-other",
      zone: null,
      imageUrl: "/x.png",
      description: null,
      priceKrw: null,
      forSale: false,
      likeCount: i,
      widthCm: null,
    }));
    const rows = homeArtworks(artworks, featured);
    expect(rows).toHaveLength(12);
    expect(rows[0]!.id).toBe("aw-12");
    expect(rows.every((a) => a.exhibitionId === "ex-a")).toBe(true);
  });

  it("homeExhibitionHref에 쿼리 없음", () => {
    expect(homeExhibitionHref("ex-edge")).toBe("/exhibitions/ex-edge");
    expect(homeExhibitionHref("ex-edge")).not.toContain("?");
  });
});

describe("getHomeFixtures [5t]", () => {
  it("접두어·기존 갤러리 미사용·기간 섹션 커버·leafletEnabled false", () => {
    const { galleries, exhibitions } = getHomeFixtures(TODAY);
    expect(galleries.every((g) => g.id.startsWith("g-home-"))).toBe(true);
    expect(exhibitions.every((e) => e.id.startsWith("ex-home-"))).toBe(true);
    expect(galleries.map((g) => g.id)).not.toContain("g-hannam");
    expect(galleries.map((g) => g.id)).not.toContain("g-seochon");
    expect(galleries.map((g) => g.id)).not.toContain("g-busan");
    expect(exhibitions.every((e) => e.leafletEnabled === false)).toBe(true);

    const base = homeBaseExhibitions(exhibitions, galleries, TODAY);
    expect(upcoming(base, TODAY).length).toBeGreaterThanOrEqual(1);
    expect(closingSoon(base, TODAY).length).toBeGreaterThanOrEqual(1);
    expect(thisWeek(base, TODAY).length).toBeGreaterThanOrEqual(1);
  });
});
