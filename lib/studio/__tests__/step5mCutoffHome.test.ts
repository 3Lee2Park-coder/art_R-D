import { describe, expect, it } from "vitest";
import { exhibitionSeed, gallerySeed } from "@/lib/data";
import { readExhibitionReportSource } from "@/lib/leaflet/exhibitionReportSource";
import { listStudioInquiries } from "@/lib/leaflet/inquiry";
import {
  buildHomeKpis,
  buildPriorityInquiries,
  inquiriesForExhibition,
} from "@/lib/studio/relationshipHome";
import { listStudioExhibitionCustomers } from "@/lib/studio/studioCustomers";

describe("5m ended gallery home inquiry cutoff", () => {
  it("해변+ex-tide: 신규 KPI·우선 문의에 컷오프 뒤가 없다", () => {
    const gallery = gallerySeed.find((g) => g.id === "g-busan")!;
    expect(gallery.name).toContain("해변");
    expect(gallery.contractState).toBe("ended");
    expect(gallery.contractEndAt).toBeTruthy();
    const endAt = gallery.contractEndAt!;
    const exhibitionIds = exhibitionSeed
      .filter((e) => e.galleryId === gallery.id)
      .map((e) => e.id);

    const withoutCutoff = inquiriesForExhibition("ex-tide");
    const withCutoff = inquiriesForExhibition("ex-tide", endAt);
    expect(withCutoff.length).toBeLessThan(withoutCutoff.length);
    expect(
      withCutoff.some(
        (q) =>
          q.name === "컷오프뒤손님" ||
          q.leafletId.startsWith("lf-t-after-") ||
          /tide-after.*@example\.com/.test(q.contactValue),
      ),
    ).toBe(false);

    const source = readExhibitionReportSource("ex-tide", undefined, {
      contractEndAt: endAt,
    });
    const kpis = buildHomeKpis(
      source,
      "ex-tide",
      gallery.id,
      exhibitionIds,
      endAt,
    );
    const expectedNew = withCutoff.filter((q) => q.status === "신규").length;
    expect(kpis.newInquiries).toBe(expectedNew);
    expect(kpis.newInquiries).toBe(1);

    const customers = listStudioExhibitionCustomers({
      galleryId: gallery.id,
      exhibitionIds,
      exhibitionId: "ex-tide",
      contractEndAt: endAt,
    });
    const priority = buildPriorityInquiries(
      "ex-tide",
      [],
      customers,
      10,
      endAt,
    );
    expect(priority.every((p) => p.inquiry.name !== "컷오프뒤손님")).toBe(true);
    expect(
      priority.every((p) => !p.inquiry.leafletId.startsWith("lf-t-after-")),
    ).toBe(true);
  });

  it("한남+ex-winter: 컷오프 null이면 홈 신규 수가 전체 신규와 같다", () => {
    const gallery = gallerySeed.find((g) => g.id === "g-hannam")!;
    const exhibitionIds = exhibitionSeed
      .filter((e) => e.galleryId === gallery.id)
      .map((e) => e.id);
    const source = readExhibitionReportSource("ex-winter", undefined, {});
    const all = inquiriesForExhibition("ex-winter");
    const kpis = buildHomeKpis(
      source,
      "ex-winter",
      gallery.id,
      exhibitionIds,
      null,
    );
    expect(kpis.newInquiries).toBe(all.filter((q) => q.status === "신규").length);
    expect(kpis.newInquiries).toBe(
      listStudioInquiries().filter(
        (q) => q.exhibitionId === "ex-winter" && q.status === "신규",
      ).length,
    );
    expect(all.length).toBeGreaterThanOrEqual(15);
    expect(kpis.newInquiries).toBe(7);
  });
});
