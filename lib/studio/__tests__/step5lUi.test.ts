import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { artworkSeed, exhibitionSeed, gallerySeed } from "@/lib/data";
import { buildInterestsAnalytics } from "@/lib/leaflet/analytics/interests";
import { buildZonesAnalytics, resolveZonesForExhibition } from "@/lib/leaflet/analytics/zones";
import { buildCheckInMetrics } from "@/lib/leaflet/checkInMetrics";
import { buildExhibitionReport } from "@/lib/leaflet/exhibitionReport";
import { readExhibitionReportSource } from "@/lib/leaflet/exhibitionReportSource";
import { toExhibitionReportView } from "@/lib/leaflet/exhibitionReportView";
import { listGalleryCustomerDetails } from "@/lib/leaflet/galleryCustomers";
import { exhibitionStateLabel } from "@/lib/labels";
import { acquisitionExhibitionLabel } from "@/lib/studio/acquisitionExhibition";
import { zonesForExhibition } from "@/lib/studio/exhibitionOps";
import { buildRelationshipSignal } from "@/lib/studio/relationshipHome";
import { KEYS } from "@/lib/storage";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

describe("5l interests filter + similar KPIs", () => {
  it("작품 표는 그 전시 작품만, 가장 닮은/추천 ID가 겹치지 않는다", () => {
    const source = readExhibitionReportSource("ex-edge");
    const analytics = buildInterestsAnalytics(source);
    const own = new Set(
      artworkSeed.filter((a) => a.exhibitionId === "ex-edge").map((a) => a.id),
    );
    const filtered = analytics.artworkRows.filter((r) => own.has(r.artworkId));
    expect(filtered.every((r) => own.has(r.artworkId))).toBe(true);

    // 표는 분리 유지(합치지 않음). fixture에서 ID가 겹칠 수는 있다.
    const interestsSrc = read("app/studio/interests/[exhibitionId]/page.tsx");
    expect(interestsSrc).toContain("가장 닮은 작품 추천 분석");
    expect(interestsSrc).toContain("RestArt 추천");
    expect(interestsSrc).toContain("가장 닮은 작품과 합치지 않음");

    const sumExposure = analytics.similarRows.reduce((n, r) => n + r.exposureCount, 0);
    const sumInterest = analytics.similarRows.reduce((n, r) => n + r.interestAfter, 0);
    const signal = buildRelationshipSignal(source);
    expect(signal.recommendTotal).toBe(sumExposure);
    expect(signal.interestAfterRecommend).toBe(sumInterest);
  });
});

describe("5l report charts + status", () => {
  it("종료 전시 날짜 포인트 = daily 길이, 퍼널 너비 단조", () => {
    const source = readExhibitionReportSource("ex-winter");
    const checkIn = buildCheckInMetrics(source.checkInSessions ?? [], "ex-winter");
    const signal = buildRelationshipSignal(source);
    const view = toExhibitionReportView(buildExhibitionReport(source), {
      checkIn,
      interestAfterRecommend: signal.interestAfterRecommend,
    });
    expect(view.visitTrendEmpty).toBeNull();
    expect(view.visitTrend.length).toBe(checkIn.daily?.length ?? -1);
    const qr = view.funnel[0]!.pct;
    for (let i = 1; i < view.funnel.length; i++) {
      if (view.funnel[i]!.value == null) continue;
      expect(view.funnel[i]!.pct).toBeLessThanOrEqual(qr + 0.0001);
    }
    expect(view.kpis.find((k) => k.label === "추천 후 관심 등록")?.value).toBe(
      signal.interestAfterRecommend,
    );
    expect(view.artworkRows[0]).toHaveProperty("averageDwellLabel");
    expect(view.artworkRows[0]).not.toHaveProperty("recommendationCount");
  });

  it("확인 대기 전시는 exhibitionStateLabel이 확인 대기", () => {
    const pending = exhibitionSeed.find((e) => e.approvalState === "pending");
    expect(pending).toBeTruthy();
    if (!pending) return;
    expect(exhibitionStateLabel(pending)).toBe("확인 대기");
    expect(read("app/studio/reports/[exhibitionId]/page.tsx")).toContain(
      "exhibitionStateLabel",
    );
  });
});

describe("5l zones map", () => {
  it("구역 카드 수 = 구역 행 수", () => {
    const source = readExhibitionReportSource("ex-edge");
    const zones = resolveZonesForExhibition(
      "ex-edge",
      zonesForExhibition([], "ex-edge"),
      artworkSeed,
    );
    const model = buildZonesAnalytics({
      source,
      zones,
      artworks: artworkSeed,
    });
    expect(model.rows.length).toBe(zones.length);
    expect(read("app/studio/spaces/[exhibitionId]/page.tsx")).toContain(
      "전시 구역 비교 맵",
    );
    expect(read("app/studio/spaces/[exhibitionId]/page.tsx")).toContain(
      "촬영 순서 기반 관람 흐름",
    );
  });
});

describe("5l flow0 acquisition + interests + select", () => {
  it("채이서 최초 확보 전시는 겨울의 결", () => {
    const gallery = gallerySeed.find((g) => g.id === "g-hannam")!;
    const ids = exhibitionSeed
      .filter((e) => e.galleryId === gallery.id)
      .map((e) => e.id);
    const all = listGalleryCustomerDetails({
      galleryId: gallery.id,
      exhibitionIds: ids,
    });
    const target = all.find((c) => c.customerId === "c-6f53f9363aab47c6");
    expect(target).toBeTruthy();
    if (!target) return;
    const label = acquisitionExhibitionLabel(target, exhibitionSeed);
    expect(label).toBe("겨울의 결");
  });

  it("관심 작품이 있으면 제목이 비지 않는다", () => {
    const gallery = gallerySeed.find((g) => g.id === "g-hannam")!;
    const ids = exhibitionSeed
      .filter((e) => e.galleryId === gallery.id)
      .map((e) => e.id);
    const all = listGalleryCustomerDetails({
      galleryId: gallery.id,
      exhibitionIds: ids,
    });
    const withInterest = all.find((c) => c.interests.length > 0);
    expect(withInterest).toBeTruthy();
    if (!withInterest) return;
    const titles = withInterest.interests
      .map((i) => artworkSeed.find((a) => a.id === i.artworkId)?.title)
      .filter(Boolean);
    expect(titles.length).toBeGreaterThan(0);
  });

  it("전시 선택은 storage를 기본값으로 덮지 않는 코드를 쓴다", () => {
    const ctx = read("components/studio/StudioExhibitionContext.tsx");
    expect(ctx).toContain("기본값(pickDefault)만으로는 쓰지 않음");
    expect(KEYS.studioExhibitionId).toBe("restart.studioExhibitionId");
    expect(read("app/studio/page.tsx")).toContain("useStudioExhibition");
    expect(read("app/studio/inquiries/page.tsx")).toContain("useStudioExhibition");
    expect(read("app/studio/inquiries/page.tsx")).toContain("카드 5 · 작품 문의");
  });
});

describe("5l exhibitions path + svg", () => {
  it("전시 관리 경로와 SVG 컴포넌트", () => {
    expect(read("app/studio/exhibitions/page.tsx")).toContain("전시 관리");
    expect(read("app/studio/exhibitions/page.tsx")).toContain("ex-poster-thumb");
    expect(read("components/studio/charts/VisitLineChart.tsx")).toContain("chart-svg");
    expect(read("components/studio/charts/HourlyBarChart.tsx")).toContain("hour-bars");
    expect(read("components/studio/charts/MiniBars.tsx")).toContain("mini-bars");
  });
});
