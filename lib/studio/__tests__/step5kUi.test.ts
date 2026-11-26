import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { exhibitionSeed, gallerySeed } from "@/lib/data";
import { customerIdFromKeys } from "@/lib/leaflet/customersFromSource";
import { normalizeContactKey } from "@/lib/leaflet/contactKey";
import { listGalleryCustomers } from "@/lib/leaflet/galleryCustomers";
import { readExhibitionReportSource } from "@/lib/leaflet/exhibitionReportSource";
import { listStudioInquiries } from "@/lib/leaflet/inquiry";
import { KEYS } from "@/lib/storage";
import {
  registerManualCustomer,
  validateManualCustomerInput,
  listManualCustomers,
} from "@/lib/studio/manualCustomers";
import {
  STUDIO_NAV_GROUPS,
  STUDIO_NAV_UNCONTRACTED,
  crumbLabel,
} from "@/lib/studio/nav";
import {
  buildHomeKpis,
  contactsSecuredFromReport,
  inquiriesForExhibition,
} from "@/lib/studio/relationshipHome";
import {
  facadeExhibitionCustomerCount,
  facadeGalleryCustomerCount,
  listStudioGalleryCustomers,
} from "@/lib/studio/studioCustomers";
import { pathNeedsContractLanding } from "@/lib/studioAccess";
import { accessDecision } from "@/lib/access";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

function memoryStorage(seed: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(seed));
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  } as Storage;
}

describe("5k routes + nav", () => {
  it("/studio 홈·전시 관리 경로·네비 라벨", () => {
    expect(read("app/studio/page.tsx")).toContain("갤러리 고객 인텔리전스");
    expect(read("app/studio/page.tsx")).toContain("연락처 확인 고객");
    expect(read("app/studio/exhibitions/page.tsx")).toContain("전시 관리");
    expect(crumbLabel("/studio")).toBe("고객 인텔리전스");
    expect(crumbLabel("/studio/exhibitions")).toBe("전시 관리");
    const home = STUDIO_NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === "home")!;
    expect(home.label).toBe("고객 인텔리전스");
    expect(home.href(null)).toBe("/studio");
    const ex = STUDIO_NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === "exhibitions")!;
    expect(ex.href(null)).toBe("/studio/exhibitions");
    expect(STUDIO_NAV_UNCONTRACTED.find((i) => i.id === "exhibitions")!.href(null)).toBe(
      "/studio/exhibitions",
    );
  });

  it("비계약은 /studio → contract, 전시 관리는 허용", () => {
    expect(pathNeedsContractLanding("/studio")).toBe(true);
    expect(accessDecision("gallery-uncontracted", "/studio")).toEqual({
      ok: false,
      to: "/studio/contract",
    });
    expect(accessDecision("gallery-uncontracted", "/studio/exhibitions")).toEqual({
      ok: true,
    });
  });
});

describe("5k home KPI facade", () => {
  it("연락처 확인 고객 = 전시 고객 목록 수 (사람 단위)", () => {
    const gallery = gallerySeed.find((g) => g.id === "g-hannam")!;
    const exhibitionIds = exhibitionSeed
      .filter((e) => e.galleryId === gallery.id)
      .map((e) => e.id);
    const exhibitionId = "ex-edge";
    const source = readExhibitionReportSource(exhibitionId, undefined, {
      skipFixtures: false,
    });
    const kpis = buildHomeKpis(
      source,
      exhibitionId,
      gallery.id,
      exhibitionIds,
      null,
    );
    const listCount = facadeExhibitionCustomerCount({
      galleryId: gallery.id,
      exhibitionIds,
      exhibitionId,
    });
    expect(kpis.contactsConfirmed).toBe(listCount);
    expect(kpis.contactsConfirmed).toBe(contactsSecuredFromReport(source));
  });
});

describe("5k customers + inquiries UI copy", () => {
  it("전체/전시별 고객 열·드로어·문의 필터", () => {
    const all = read("app/studio/customers/page.tsx");
    expect(all).toContain("전체 고객");
    expect(all).toContain("갤러리 직접 등록");
    expect(all).toContain("CustomerDrawer");
    expect(all).not.toContain('href={`/studio/customers/${');

    const ex = read("app/studio/exhibitions/[exhibitionId]/customers/page.tsx");
    expect(ex).toContain("전시별 고객");
    expect(ex).toContain("전체 고객 보기");
    expect(ex).toContain("가장 닮은 작품(선택 전시)");

    const inq = read("app/studio/inquiries/page.tsx");
    expect(inq).toContain("문의 인박스");
    expect(inq).toContain("유입 경로");
    expect(inq).toContain("미배정");
    expect(inq).not.toContain("판매 결과");
    expect(inq).toContain("selectedExId");
  });

  it("문의 목록은 선택 전시만", () => {
    const all = listStudioInquiries();
    const edge = inquiriesForExhibition("ex-edge");
    expect(edge.every((q) => q.exhibitionId === "ex-edge")).toBe(true);
    expect(edge.length).toBe(all.filter((q) => q.exhibitionId === "ex-edge").length);
    const other = all.filter((q) => q.exhibitionId !== "ex-edge");
    if (other.length > 0) {
      expect(edge.some((q) => other.some((o) => o.id === q.id))).toBe(false);
    }
  });
});

describe("5k manual customer register", () => {
  beforeEach(() => {
    // vitest 환경 localStorage 가 없으면 memory store만 사용
  });

  it("이름+이메일/전화 검증·해시·대소문자 병합", () => {
    expect(
      validateManualCustomerInput({
        name: "",
        email: "a@b.c",
        consentContact: false,
        consentNews: false,
      }),
    ).toBeTruthy();
    expect(
      validateManualCustomerInput({
        name: "테스트",
        consentContact: false,
        consentNews: false,
      }),
    ).toMatch(/이메일 또는 전화번호/);

    const store = memoryStorage();
    const a = registerManualCustomer(
      {
        name: "홍길동",
        email: "Person@Example.com",
        consentContact: true,
        consentNews: false,
      },
      store,
    );
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    const key = normalizeContactKey("Person@Example.com", "email")!;
    expect(a.customerId).toBe(customerIdFromKeys([key]));
    expect(a.created).toBe(true);

    const b = registerManualCustomer(
      {
        name: "다른이름",
        email: "person@example.com",
        consentContact: false,
        consentNews: true,
      },
      store,
    );
    expect(b.ok).toBe(true);
    if (!b.ok) return;
    expect(b.customerId).toBe(a.customerId);
    expect(b.created).toBe(false);
    expect(listManualCustomers(store)).toHaveLength(1);
  });

  it("전체 고객 목록에 수동 등록이 포함되고 파사드 수와 CSV 기준이 맞다", () => {
    const gallery = gallerySeed.find((g) => g.id === "g-hannam")!;
    const exhibitionIds = exhibitionSeed
      .filter((e) => e.galleryId === gallery.id)
      .map((e) => e.id);
    const store = memoryStorage();
    const facade = facadeGalleryCustomerCount({
      galleryId: gallery.id,
      exhibitionIds,
      storage: store,
    });
    expect(listGalleryCustomers({ galleryId: gallery.id, exhibitionIds, storage: store })).toHaveLength(
      facade,
    );
    registerManualCustomer(
      {
        name: "수동고객",
        email: "manual-5k@example.com",
        consentContact: true,
        consentNews: false,
      },
      store,
    );
    const merged = listStudioGalleryCustomers({
      galleryId: gallery.id,
      exhibitionIds,
      storage: store,
    });
    expect(merged.length).toBe(facade + 1);
    expect(merged.some((c) => c.kind === "manual")).toBe(true);
  });
});

describe("5k drawer + memo keys", () => {
  it("스토리지 키와 드로어 소제목", () => {
    expect(KEYS.studioCustomerMemos).toBe("restart.studioCustomerMemos");
    expect(KEYS.studioManualCustomers).toBe("restart.studioManualCustomers");
    expect(KEYS.studioInquiryFollowUps).toBe("restart.studioInquiryFollowUps");
    const drawer = read("components/studio/CustomerDrawer.tsx");
    expect(drawer).toContain("연락처 확인");
    expect(drawer).toContain("전시 방문 이력 · 전체 기간");
    expect(drawer).toContain("가장 닮은 작품 추천 이력");
    expect(drawer).toContain("갤러리 내부 메모");
    const inq = read("components/studio/InquiryDrawer.tsx");
    expect(inq).toContain("문의 상태 및 후속 일정 저장");
    expect(inq).toContain("고객 프로필 열기");
    expect(inq).not.toContain("김민혁");
    expect(inq).not.toContain("이수진");
  });
});
