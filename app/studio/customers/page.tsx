"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/components/providers";
import { Frame } from "@/components/ui";
import { CustomerDrawer } from "@/components/studio/CustomerDrawer";
import { NewCustomerModal } from "@/components/studio/NewCustomerModal";
import {
  canViewGalleryCustomers,
  CUSTOMER_ACCESS_DENIED,
} from "@/lib/leaflet/reportAccess";
import { formatDate } from "@/lib/format";
import { downloadCsv } from "@/lib/studio/exportCsv";
import { buildAllCustomersCsvRows, CSV_FILENAMES } from "@/lib/studio/studioCsv";
import {
  getStudioGalleryCustomer,
  listStudioGalleryCustomerDetails,
  listStudioGalleryCustomers,
  type StudioCustomerListItem,
} from "@/lib/studio/studioCustomers";
import type { GalleryCustomerDetail } from "@/lib/leaflet/customersFromSource";
import { acquisitionExhibitionLabel } from "@/lib/studio/acquisitionExhibition";

type Filter = "전체" | "전시 방문" | "갤러리 등록";

export default function StudioCustomersPage() {
  const app = useApp();
  const gallery = app.galleries.find((g) => g.id === app.myGalleryId);
  const shows = useMemo(
    () => app.exhibitions.filter((e) => e.galleryId === app.myGalleryId),
    [app.exhibitions, app.myGalleryId],
  );
  const allowed = useMemo(
    () =>
      canViewGalleryCustomers({
        role: app.role,
        myGalleryId: app.myGalleryId,
        contractState: gallery?.contractState,
      }),
    [app.role, app.myGalleryId, gallery?.contractState],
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

  const exhibitionIdsKey = exhibitionIds.join(",");
  const detailsById = useMemo(() => {
    void tick;
    if (!app.ready || !allowed || !app.myGalleryId) {
      return new Map<string, GalleryCustomerDetail>();
    }
    const details = listStudioGalleryCustomerDetails({
      galleryId: app.myGalleryId,
      exhibitionIds: exhibitionIdsKey ? exhibitionIdsKey.split(",") : [],
      contractEndAt: cutoff,
    });
    return new Map(details.map((d) => [d.customerId, d]));
  }, [app.ready, allowed, app.myGalleryId, exhibitionIdsKey, cutoff, tick]);

  const items = useMemo(() => {
    void tick;
    if (!app.ready || !allowed || !app.myGalleryId) return [];
    return listStudioGalleryCustomers({
      galleryId: app.myGalleryId,
      exhibitionIds: exhibitionIdsKey ? exhibitionIdsKey.split(",") : [],
      contractEndAt: cutoff,
    });
  }, [app.ready, allowed, app.myGalleryId, exhibitionIdsKey, cutoff, tick]);

  const exLinked = items.filter((c) => c.visitExhibitionIds.length > 0);
  const manuals = items.filter((c) => c.kind === "manual");
  const optIn = items.filter((c) => c.consentNews === true);

  const filtered = items.filter((c) => {
    if (filter === "전시 방문" && c.visitExhibitionIds.length === 0) return false;
    if (filter === "갤러리 등록" && c.kind !== "manual") return false;
    const hay = `${c.name ?? ""}${c.customerId}${c.emails.join("")}${c.phones.join("")}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  function openRow(c: StudioCustomerListItem) {
    if (!app.myGalleryId) return;
    const detail = getStudioGalleryCustomer({
      galleryId: app.myGalleryId,
      exhibitionIds,
      contractEndAt: cutoff,
      customerId: c.customerId,
    });
    setDrawer(detail);
  }

  function exportCsv() {
    const rows = buildAllCustomersCsvRows({
      role: app.role,
      gallery,
      exhibitions: app.exhibitions,
      artworkTitle: (id) => app.artworks.find((a) => a.id === id)?.title ?? "",
    });
    if (rows) downloadCsv(CSV_FILENAMES.allCustomers, rows);
  }

  if (!allowed) {
    return (
      <Frame width="utility">
        <div className="page-headline">
          <h1>전체 고객</h1>
        </div>
        <p>{CUSTOMER_ACCESS_DENIED}</p>
      </Frame>
    );
  }

  return (
    <Frame width="utility">
      <div className="flex flex-wrap items-start justify-between gap-3 page-headline">
        <div>
          <h1>전체 고객</h1>
          <p className="lead">
            선택 전시와 관계없이 갤러리가 확보한 모든 고객을 통합 관리합니다. 익명
            방문 세션은 제외됩니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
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
          <small>전체 고객</small>
          <b>{items.length}명</b>
        </div>
        <div className="kpi-card">
          <small>전시 방문 고객</small>
          <b>{exLinked.length}명</b>
        </div>
        <div className="kpi-card">
          <small>갤러리 직접 등록</small>
          <b>{manuals.length}명</b>
        </div>
        <div className="kpi-card">
          <small>전시 소식 동의</small>
          <b>{optIn.length}명</b>
        </div>
      </div>

      <div className="studio-section-card">
        <div className="toolbar-row">
          <input
            className="search-input"
            placeholder="이름, 고객 ID, 이메일, 전화번호, 획득 전시 검색"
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
          <span className="text-mute" style={{ fontSize: 10 }}>
            {filtered.length}명
          </span>
        </div>
        <div className="table-wrap">
          <table className="studio-table">
            <thead>
              <tr>
                <th>고객</th>
                <th>최초 확보 전시</th>
                <th>이메일</th>
                <th>전화번호</th>
                <th>방문 전시</th>
                <th>방문 횟수</th>
                <th>관심 작품 전체</th>
                <th>문의</th>
                <th>전시 소식</th>
                <th>최근 활동</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="studio-empty">
                    고객이 없습니다.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const detail = detailsById.get(c.customerId);
                  const firstEx = detail
                    ? acquisitionExhibitionLabel(detail, shows, {
                        isManual: c.kind === "manual",
                      })
                    : c.kind === "manual"
                      ? "갤러리 직접 등록"
                      : "—";
                  const visitNames = c.visitExhibitionIds
                    .map((vid) => shows.find((e) => e.id === vid)?.title)
                    .filter(Boolean)
                    .join(", ");
                  const interestTitles = detail
                    ? [
                        ...new Set(
                          detail.interests.map((i) => {
                            const t = app.artworks.find((a) => a.id === i.artworkId)
                              ?.title;
                            return t && !t.startsWith("aw-") ? t : t ?? "";
                          }),
                        ),
                      ].filter(Boolean)
                    : [];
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
                      <td>{firstEx}</td>
                      <td>{c.emails[0] || "—"}</td>
                      <td>{c.phones[0] || "—"}</td>
                      <td>{visitNames || "—"}</td>
                      <td>{c.visitCount ? `${c.visitCount}회` : "—"}</td>
                      <td>{interestTitles.join(", ") || "—"}</td>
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
        onRegistered={(r) => {
          setTick((n) => n + 1);
          openRow({
            customerId: r.customerId,
            name: null,
            displayKind: "identified",
            lastVisitAt: null,
            exhibitionIds: [],
            hasInquiry: false,
            emails: [],
            phones: [],
            consentNews: null,
            kind: "manual",
            visitExhibitionIds: [],
            visitCount: 0,
          });
        }}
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
