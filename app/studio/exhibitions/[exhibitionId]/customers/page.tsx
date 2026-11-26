"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useApp } from "@/components/providers";
import { Frame } from "@/components/ui";
import { CustomerDrawer } from "@/components/studio/CustomerDrawer";
import { NewCustomerModal } from "@/components/studio/NewCustomerModal";
import {
  canViewExhibitionReport,
  CUSTOMER_ACCESS_DENIED,
  REPORT_ACCESS_DENIED,
} from "@/lib/leaflet/reportAccess";
import { formatDate, oneParam } from "@/lib/format";
import { downloadCsv } from "@/lib/studio/exportCsv";
import {
  buildExhibitionCustomersCsvRows,
  CSV_FILENAMES,
} from "@/lib/studio/studioCsv";
import {
  getStudioGalleryCustomer,
  listStudioExhibitionCustomers,
  type StudioCustomerListItem,
} from "@/lib/studio/studioCustomers";
import { listExhibitionCustomerDetails } from "@/lib/leaflet/galleryCustomers";
import type { GalleryCustomerDetail } from "@/lib/leaflet/customersFromSource";

type Filter = "전체" | "전시 방문" | "갤러리 등록";

export default function ExhibitionCustomersPage() {
  const exhibitionId = oneParam(useParams<{ exhibitionId: string }>().exhibitionId);
  const app = useApp();
  const exhibition = app.exhibitions.find((e) => e.id === exhibitionId);
  const gallery = app.galleries.find((g) => g.id === app.myGalleryId);
  const shows = useMemo(
    () => app.exhibitions.filter((e) => e.galleryId === app.myGalleryId),
    [app.exhibitions, app.myGalleryId],
  );
  const allowed = useMemo(
    () =>
      canViewExhibitionReport({
        role: app.role,
        myGalleryId: app.myGalleryId,
        contractState: gallery?.contractState,
        exhibitionGalleryId: exhibition?.galleryId,
      }),
    [app.role, app.myGalleryId, gallery?.contractState, exhibition?.galleryId],
  );
  const ended =
    app.role === "gallery-ended" || gallery?.contractState === "ended";
  const canRegister = allowed && !ended;

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("전체");
  const [showNew, setShowNew] = useState(false);
  const [drawer, setDrawer] = useState<GalleryCustomerDetail | null>(null);
  const [tick, setTick] = useState(0);

  const cutoff =
    gallery?.contractState === "ended" ? gallery.contractEndAt : null;
  const exhibitionIds = shows.map((e) => e.id);

  const items = useMemo(() => {
    void tick;
    if (!app.ready || !allowed || !app.myGalleryId) return [];
    return listStudioExhibitionCustomers({
      galleryId: app.myGalleryId,
      exhibitionIds: [exhibitionId],
      exhibitionId,
      contractEndAt: cutoff,
    });
  }, [app.ready, allowed, app.myGalleryId, exhibitionId, cutoff, tick]);

  const detailsById = useMemo(() => {
    void tick;
    if (!app.ready || !allowed || !app.myGalleryId) return new Map<string, GalleryCustomerDetail>();
    const details = listExhibitionCustomerDetails({
      galleryId: app.myGalleryId,
      exhibitionIds: [exhibitionId],
      exhibitionId,
      contractEndAt: cutoff,
    });
    return new Map(details.map((d) => [d.customerId, d]));
  }, [app.ready, allowed, app.myGalleryId, exhibitionId, cutoff, tick]);

  const linked = items.filter((c) => c.kind !== "manual");
  const manuals = items.filter((c) => c.kind === "manual");
  const optIn = items.filter((c) => c.consentNews === true);

  const filtered = items.filter((c) => {
    if (filter === "전시 방문" && c.kind === "manual") return false;
    if (filter === "갤러리 등록" && c.kind !== "manual") return false;
    const hay = `${c.name ?? ""}${c.customerId}${c.emails.join("")}${c.phones.join("")}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  function openRow(c: StudioCustomerListItem) {
    if (!app.myGalleryId) return;
    const detail =
      detailsById.get(c.customerId) ??
      getStudioGalleryCustomer({
        galleryId: app.myGalleryId,
        exhibitionIds,
        contractEndAt: cutoff,
        customerId: c.customerId,
      });
    setDrawer(detail);
  }

  function exportCsv() {
    const rows = buildExhibitionCustomersCsvRows(
      {
        role: app.role,
        gallery,
        exhibitions: app.exhibitions,
        artworkTitle: (id) => app.artworks.find((a) => a.id === id)?.title ?? "",
      },
      exhibitionId,
    );
    if (rows) downloadCsv(CSV_FILENAMES.exhibitionCustomers, rows);
  }

  if (!allowed) {
    return (
      <Frame width="utility">
        <div className="page-headline">
          <h1>전시별 고객</h1>
        </div>
        <p>{REPORT_ACCESS_DENIED}</p>
      </Frame>
    );
  }

  if (!exhibition) {
    return (
      <Frame width="utility">
        <div className="page-headline">
          <h1>전시별 고객</h1>
        </div>
        <p>{CUSTOMER_ACCESS_DENIED}</p>
      </Frame>
    );
  }

  return (
    <Frame width="utility">
      <div className="flex flex-wrap items-start justify-between gap-3 page-headline">
        <div>
          <h1>전시별 고객</h1>
          <p className="lead">
            선택한 전시에서 연락처가 연결된 고객의 관심 작품과 추천 이력을 확인합니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/studio/customers" className="btn btn-secondary">
            전체 고객 보기
          </Link>
          <button type="button" className="btn btn-secondary" onClick={exportCsv}>
            CSV 내보내기
          </button>
          {canRegister ? (
            <button type="button" className="btn btn-primary" onClick={() => setShowNew(true)}>
              ＋ 고객 등록
            </button>
          ) : null}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <small>고객 프로필</small>
          <b>{items.length}명</b>
        </div>
        <div className="kpi-card">
          <small>선택 전시 방문 고객</small>
          <b>{linked.length}명</b>
        </div>
        <div className="kpi-card">
          <small>갤러리 수동 등록</small>
          <b>{manuals.length}명</b>
        </div>
        <div className="kpi-card">
          <small>전시 소식 수신 동의</small>
          <b>{optIn.length}명</b>
        </div>
      </div>

      <div className="studio-section-card">
        <div className="toolbar-row">
          <input
            className="search-input"
            placeholder="이름, 고객 ID, 이메일, 전화번호 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="filter-pills">
            {(["전체", "전시 방문", "갤러리 등록"] as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                data-active={filter === f ? "true" : "false"}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="table-wrap">
          <table className="studio-table">
            <thead>
              <tr>
                <th>고객</th>
                <th>등록 경로</th>
                <th>이메일</th>
                <th>전화번호</th>
                <th>관심 작품(선택 전시)</th>
                <th>가장 닮은 작품(선택 전시)</th>
                <th>문의</th>
                <th>전시 소식</th>
                <th>최근 활동</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="studio-empty">
                    고객이 없습니다.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const detail = detailsById.get(c.customerId);
                  const interestTitles = (detail?.interests ?? [])
                    .filter((i) => i.exhibitionId === exhibitionId)
                    .map((i) => {
                      const t = app.artworks.find((a) => a.id === i.artworkId)?.title;
                      return t && !t.startsWith("aw-") ? t : t ?? "";
                    })
                    .filter(Boolean);
                  const similarTitles = (detail?.similarArtworks ?? [])
                    .filter((s) => s.exhibitionId === exhibitionId)
                    .map((s) => app.artworks.find((a) => a.id === s.artworkId)?.title)
                    .filter(Boolean) as string[];
                  return (
                    <tr
                      key={c.customerId}
                      className="clickable"
                      onClick={() => openRow(c)}
                    >
                      <td>
                        <div className="person-cell">
                          <div className="mini-avatar">
                            {(c.name || "?").slice(0, 1)}
                          </div>
                          <div>
                            <b>{c.name?.trim() || "이름 없음"}</b>
                            <div className="text-mute" style={{ fontSize: 9 }}>
                              {c.customerId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge">
                          {c.kind === "manual" ? "갤러리 수동 등록" : "전시 방문 연결"}
                        </span>
                      </td>
                      <td>{c.emails[0] || "—"}</td>
                      <td>{c.phones[0] || "—"}</td>
                      <td>{interestTitles.join(", ") || "—"}</td>
                      <td>
                        {similarTitles.length
                          ? similarTitles.slice(0, 2).join(" · ") +
                            (similarTitles.length > 2
                              ? ` 외 ${similarTitles.length - 2}점`
                              : "")
                          : "—"}
                      </td>
                      <td>{c.hasInquiry ? "문의" : "—"}</td>
                      <td>
                        {c.consentNews == null
                          ? "—"
                          : c.consentNews
                            ? "동의"
                            : "미동의"}
                      </td>
                      <td>
                        {c.lastVisitAt
                          ? formatDate(c.lastVisitAt.slice(0, 10))
                          : "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <NewCustomerModal
        open={showNew}
        onClose={() => setShowNew(false)}
        onRegistered={() => setTick((n) => n + 1)}
      />

      <CustomerDrawer
        open={Boolean(drawer)}
        customer={drawer}
        artworks={app.artworks}
        artists={app.artists}
        exhibitions={shows}
        canEditMemo={canRegister}
        onClose={() => setDrawer(null)}
      />
    </Frame>
  );
}
