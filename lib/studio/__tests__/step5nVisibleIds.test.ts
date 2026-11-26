import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { artworkSeed } from "@/lib/data";
import { buildExhibitionReport } from "@/lib/leaflet/exhibitionReport";
import type { ExhibitionReportSource } from "@/lib/leaflet/exhibitionReport";
import type { VisitorEvent } from "@/lib/leaflet/events";
import type { GalleryCustomerDetail } from "@/lib/leaflet/customersFromSource";
import {
  ALL_CUSTOMERS_CSV_HEADERS,
  EXHIBITION_CUSTOMERS_CSV_HEADERS,
  INQUIRIES_CSV_HEADERS,
} from "@/lib/studio/exportCsv";
import { buildReportSessionRows } from "@/lib/studio/reportSessions";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const SAMPLE_IDS = [
  "lf-w-05",
  "lf-e-00",
  "visit-1795672776996-llphjl",
  "c-315551240fc8851b",
  "inq-1795672996561-sx75zt",
];

function emptySource(over: Partial<ExhibitionReportSource> = {}): ExhibitionReportSource {
  return {
    exhibitionId: "ex-winter",
    exhibitionTitle: "겨울의 결",
    themeColorName: "Winter",
    leaflets: [],
    interests: [],
    inquiries: [],
    events: [],
    zonesByArtwork: {},
    ...over,
  };
}

function anonEvent(leafletId: string, at = "2026-01-10T00:00:00.000Z"): VisitorEvent {
  return {
    id: `e-${leafletId}`,
    at,
    type: "interest_add",
    leafletId,
    visitorKey: leafletId,
    identityKind: "anonymous",
  };
}

function detail(partial: Partial<GalleryCustomerDetail>): GalleryCustomerDetail {
  return {
    customerId: "c-315551240fc8851b",
    name: "검수이희연",
    displayKind: "identified",
    storedIdentityKinds: ["identified"],
    emails: ["a@b.c"],
    phones: [],
    consentContact: true,
    consentNews: null,
    visits: [],
    interests: [],
    inquiries: [],
    recommendations: [],
    similarArtworks: [],
    exhibitionIds: ["ex-winter"],
    ...partial,
  };
}

describe("5n visible IDs — report session labels", () => {
  it("리플릿 방문은 횟수이고 샘플 ID가 라벨에 없다", () => {
    const source = emptySource({
      leaflets: [
        { id: "lf-w-05", exhibitionId: "ex-winter" },
        { id: "visit-1795672776996-llphjl", exhibitionId: "ex-winter" },
      ],
      interests: [
        {
          artworkId: "aw-plane",
          exhibitionId: "ex-winter",
          leafletId: "lf-w-05",
          addedAt: "2026-01-10T00:00:00.000Z",
        },
      ],
      events: [
        anonEvent("lf-w-05"),
        anonEvent("visit-1795672776996-llphjl"),
      ],
    });
    const report = buildExhibitionReport(source);
    const customers = [
      detail({
        visits: [
          {
            exhibitionId: "ex-winter",
            exhibitionTitle: "겨울의 결",
            leafletId: "lf-e-00",
            recordedAt: "2026-01-05T00:00:00.000Z",
          },
          {
            exhibitionId: "ex-winter",
            exhibitionTitle: "겨울의 결",
            leafletId: "lf-w-05",
            recordedAt: "2026-01-06T00:00:00.000Z",
          },
        ],
        inquiries: [
          {
            id: "inq-1795672996561-sx75zt",
            exhibitionId: "ex-winter",
            createdAt: "2026-01-07T00:00:00.000Z",
            name: "검수이희연",
          },
        ],
      }),
    ];
    const rows = buildReportSessionRows({
      report,
      source,
      customers,
      artworks: artworkSeed,
    });

    const identified = rows.find((r) => r.kind === "identified");
    expect(identified?.leafletVisit).toBe("2회");
    expect(identified?.label).toBe("검수이희연");

    // lf-w-05 visit absorbed into identified → no anon row for it
    expect(rows.find((r) => r.key === "anon-lf-w-05")).toBeUndefined();

    const anon = rows.find((r) => r.key === "anon-visit-1795672776996-llphjl");
    expect(anon?.leafletVisit).toBe("1회");
    expect(anon?.interestTitles).toEqual([]);

    const labelBlob = rows
      .flatMap((r) => [r.label, r.leafletVisit, ...r.interestTitles, ...r.similarTitles])
      .join("|");
    for (const id of SAMPLE_IDS) {
      expect(labelBlob).not.toContain(id);
    }
    expect(rows.every((r) => r.leafletVisit === "—" || /^\d+회$/.test(r.leafletVisit))).toBe(
      true,
    );
  });

  it("익명 세션 관심 열은 leafletId로 붙인 작품 제목을 쓴다", () => {
    const source = emptySource({
      leaflets: [{ id: "lf-w-05", exhibitionId: "ex-winter" }],
      interests: [
        {
          artworkId: "aw-plane",
          exhibitionId: "ex-winter",
          leafletId: "lf-w-05",
          addedAt: "2026-01-10T00:00:00.000Z",
        },
      ],
      events: [anonEvent("lf-w-05")],
      artworkTitles: { "aw-plane": "평면의 온도" },
    });
    const report = buildExhibitionReport(source);
    const rows = buildReportSessionRows({
      report,
      source,
      customers: [],
      artworks: artworkSeed,
    });
    const anon = rows.find((r) => r.kind === "anonymous");
    expect(anon?.leafletVisit).toBe("1회");
    expect(anon?.inquiryCount).toBe(0);
    expect(anon?.interestTitles.length).toBeGreaterThan(0);
    expect(anon?.interestTitles.join("|")).not.toContain("lf-w-05");
    const title = artworkSeed.find((a) => a.id === "aw-plane")?.title ?? "평면의 온도";
    expect(anon?.interestTitles).toContain(title);
  });

  it("문의로 식별되면 해당 리플릿 익명 행이 남지 않는다", () => {
    const source = emptySource({
      leaflets: [{ id: "lf-e-00", exhibitionId: "ex-winter" }],
      interests: [
        {
          artworkId: "aw-plane",
          exhibitionId: "ex-winter",
          leafletId: "lf-e-00",
          addedAt: "2026-01-10T00:00:00.000Z",
        },
      ],
      inquiries: [
        {
          id: "inq-1795672996561-sx75zt",
          leafletId: "lf-e-00",
          exhibitionId: "ex-winter",
          createdAt: "2026-01-11T00:00:00.000Z",
          name: "검수이희연",
          contactMethod: "email",
          contactValue: "a@b.c",
          inquiredArtworkIds: ["aw-plane"],
          consentContact: true,
          identityKind: "identified",
        },
      ],
    });
    const report = buildExhibitionReport(source);
    const customers = [
      detail({
        visits: [
          {
            exhibitionId: "ex-winter",
            exhibitionTitle: "겨울의 결",
            leafletId: "lf-e-00",
            recordedAt: "2026-01-11T00:00:00.000Z",
          },
        ],
        interests: [
          {
            artworkId: "aw-plane",
            exhibitionId: "ex-winter",
            addedAt: "2026-01-10T00:00:00.000Z",
          },
        ],
      }),
    ];
    const rows = buildReportSessionRows({
      report,
      source,
      customers,
      artworks: artworkSeed,
    });
    expect(rows.some((r) => r.kind === "anonymous")).toBe(false);
    expect(rows.some((r) => r.kind === "identified")).toBe(true);
  });
});

describe("5n visible IDs — UI source + CSV keep", () => {
  it("화면 라벨에서 내부 ID JSX를 제거했다", () => {
    expect(read("app/studio/customers/page.tsx")).not.toMatch(
      /text-mute[\s\S]{0,120}\{c\.customerId\}/,
    );
    expect(read("app/studio/exhibitions/[exhibitionId]/customers/page.tsx")).not.toMatch(
      /text-mute[\s\S]{0,120}\{c\.customerId\}/,
    );
    expect(read("app/studio/inquiries/page.tsx")).not.toContain("<b>{q.id}</b>");
    expect(read("components/studio/CustomerDrawer.tsx")).not.toContain("· {v.leafletId}");
    expect(read("components/studio/CustomerDrawer.tsx")).not.toContain("<b>{q.id}</b>");
    expect(read("components/studio/InquiryDrawer.tsx")).not.toContain("{inquiry.id}");
    expect(read("components/studio/InquiryDrawer.tsx")).not.toContain("` · ${customerId}`");
  });

  it("CSV 헤더는 고객ID·inquiry_id·customer_id를 유지한다", () => {
    expect(ALL_CUSTOMERS_CSV_HEADERS).toContain("고객ID");
    expect(EXHIBITION_CUSTOMERS_CSV_HEADERS).toContain("customer_id");
    expect(INQUIRIES_CSV_HEADERS).toContain("inquiry_id");
    expect(INQUIRIES_CSV_HEADERS).toContain("customer_id");
  });
});
