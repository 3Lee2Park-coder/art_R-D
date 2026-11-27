"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/providers";
import { Frame } from "@/components/ui";
import { CustomerDrawer } from "@/components/studio/CustomerDrawer";
import { InquiryDrawer } from "@/components/studio/InquiryDrawer";
import { useStudioExhibition } from "@/components/studio/StudioExhibitionContext";
import { isOnOrBeforeContractEnd } from "@/lib/leaflet/contractCutoff";
import { listStudioInquiries, type Inquiry } from "@/lib/leaflet/inquiry";
import type { InquiryStatus } from "@/lib/leaflet/inquiryStatus";
import { formatDate } from "@/lib/format";
import { LOCALE_INBOX_TAGS } from "@/lib/i18n/locale";
import { downloadCsv } from "@/lib/studio/exportCsv";
import { buildInquiriesCsvRows, CSV_FILENAMES } from "@/lib/studio/studioCsv";
import { getInquiryFollowUp } from "@/lib/studio/inquiryFollowUp";
import { getStudioGalleryCustomer } from "@/lib/studio/studioCustomers";
import { canMutateStudioInquiry } from "@/lib/studioAccess";
import { normalizeContactKey } from "@/lib/leaflet/contactKey";
import { customerIdFromKeys } from "@/lib/leaflet/customersFromSource";
import type { GalleryCustomerDetail } from "@/lib/leaflet/customersFromSource";

function inquirySourceLabel(inq: Inquiry): string {
  if (inq.leafletId) return "카드 5 · 작품 문의";
  return "—";
}

type StatusFilter = "전체" | InquiryStatus;

function customerIdForInquiry(inq: Inquiry): string | null {
  const key = normalizeContactKey(inq.contactValue, inq.contactMethod);
  if (!key) return null;
  return customerIdFromKeys([key]);
}

export default function StudioInquiriesPage() {
  const app = useApp();
  const { selectedExhibitionId: selectedExId } = useStudioExhibition();
  const gallery = app.galleries.find((g) => g.id === app.myGalleryId);
  const shows = useMemo(
    () => app.exhibitions.filter((e) => e.galleryId === app.myGalleryId),
    [app.exhibitions, app.myGalleryId],
  );
  const [items, setItems] = useState<Inquiry[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("전체");
  const [drawerInquiry, setDrawerInquiry] = useState<Inquiry | null>(null);
  const [drawerCustomer, setDrawerCustomer] = useState<GalleryCustomerDetail | null>(null);

  const canMutate = canMutateStudioInquiry(app.role, gallery?.contractState);
  const cutoff =
    gallery?.contractState === "ended" ? gallery.contractEndAt : null;
  const exhibitionIds = shows.map((e) => e.id);

  useEffect(() => {
    if (!app.ready) return;
    setItems(listStudioInquiries());
  }, [app.ready, selectedExId]);

  const selected = useMemo(() => {
    if (!selectedExId) return [];
    return items.filter((i) => {
      if (i.exhibitionId !== selectedExId) return false;
      if (cutoff && !isOnOrBeforeContractEnd(i.createdAt, cutoff)) return false;
      return true;
    });
  }, [items, selectedExId, cutoff]);

  const filtered = selected.filter((q) => {
    if (filter !== "전체" && q.status !== filter) return false;
    const art = app.artworks.find((a) => a.id === q.inquiredArtworkIds[0]);
    const hay = `${q.id}${q.name}${art?.title ?? ""}${q.message ?? ""}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  const kpiBase = selected;
  const kpis = {
    전체: kpiBase.length,
    신규: kpiBase.filter((q) => q.status === "신규").length,
    "후속 예정": kpiBase.filter((q) => q.status === "후속 예정").length,
    "연락 완료": kpiBase.filter((q) => q.status === "연락 완료").length,
  };

  function exportCsv() {
    if (!selectedExId) return;
    const rows = buildInquiriesCsvRows(
      {
        role: app.role,
        gallery,
        exhibitions: app.exhibitions,
        artworkTitle: (id) => app.artworks.find((a) => a.id === id)?.title ?? "",
      },
      selectedExId,
    );
    if (rows) downloadCsv(CSV_FILENAMES.inquiries, rows);
  }

  return (
    <Frame width="utility">
      <div className="flex flex-wrap items-start justify-between gap-3 page-headline">
        <div>
          <h1>문의 인박스</h1>
          <p className="lead">
            선택 전시에서 들어온 작품 문의를 담당자·상태·후속 연락 일정으로 관리합니다.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={exportCsv}>
          문의 내보내기
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <small>전체 문의</small>
          <b>{kpis.전체}건</b>
        </div>
        <div className="kpi-card">
          <small>신규</small>
          <b>{kpis.신규}건</b>
        </div>
        <div className="kpi-card">
          <small>후속 예정</small>
          <b>{kpis["후속 예정"]}건</b>
        </div>
        <div className="kpi-card">
          <small>연락 완료</small>
          <b>{kpis["연락 완료"]}건</b>
        </div>
      </div>

      <div className="studio-section-card">
        <div className="toolbar-row">
          <input
            className="search-input"
            placeholder="문의 ID, 고객, 작품명 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="filter-pills">
            {(
              ["전체", "신규", "후속 예정", "연락 완료", "종료"] as StatusFilter[]
            ).map((f) => (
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
                <th>접수</th>
                <th>고객</th>
                <th>문의 작품</th>
                <th>유입 경로</th>
                <th>상태</th>
                <th>담당자</th>
                <th>후속 일정</th>
                <th aria-label="상세" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="studio-empty">
                    문의가 없습니다.
                  </td>
                </tr>
              ) : (
                filtered.map((q) => {
                  const art = app.artworks.find(
                    (a) => a.id === q.inquiredArtworkIds[0],
                  );
                  const artist = art
                    ? app.artists.find((a) => a.id === art.artistId)?.name
                    : null;
                  const due = getInquiryFollowUp(q.id).due;
                  return (
                    <tr
                      key={q.id}
                      className="clickable"
                      onClick={() => setDrawerInquiry(q)}
                    >
                      <td>
                        <b>{formatDate(q.createdAt.slice(0, 10))}</b>
                        {q.locale && LOCALE_INBOX_TAGS[q.locale] ? (
                          <span className="text-mute" style={{ marginLeft: 6, fontSize: 10 }}>
                            {LOCALE_INBOX_TAGS[q.locale]}
                          </span>
                        ) : null}
                      </td>
                      <td>
                        <b>{q.name || "이름 없음"}</b>
                      </td>
                      <td>
                        <div className="rank-row" style={{ border: 0, padding: 0 }}>
                          {art?.imageUrl ? (
                             
                            <img className="work-thumb" src={art.imageUrl} alt="" />
                          ) : (
                            <div className="work-thumb" />
                          )}
                          <div>
                            <b>{art?.title ?? "작품 정보 없음"}</b>
                            <div className="text-mute" style={{ fontSize: 9 }}>
                              {artist ?? ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{inquirySourceLabel(q)}</td>
                      <td>
                        <span className="status-badge" data-status={q.status}>
                          {q.status}
                        </span>
                      </td>
                      <td>미배정</td>
                      <td>{due || "—"}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDrawerInquiry(q);
                          }}
                        >
                          상세
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <InquiryDrawer
        open={Boolean(drawerInquiry)}
        inquiry={drawerInquiry}
        customerName={drawerInquiry?.name ?? null}
        customerId={drawerInquiry ? customerIdForInquiry(drawerInquiry) : null}
        customerEmail={
          drawerInquiry?.contactMethod === "email"
            ? drawerInquiry.contactValue
            : null
        }
        customerPhone={
          drawerInquiry?.contactMethod === "phone"
            ? drawerInquiry.contactValue
            : null
        }
        artworks={app.artworks}
        artists={app.artists}
        canMutate={canMutate}
        onClose={() => setDrawerInquiry(null)}
        onOpenCustomer={(id) => {
          if (!app.myGalleryId) return;
          const detail = getStudioGalleryCustomer({
            galleryId: app.myGalleryId,
            exhibitionIds,
            contractEndAt: cutoff,
            customerId: id,
          });
          setDrawerCustomer(detail);
        }}
        onSaved={(inq) => {
          setDrawerInquiry(inq);
          setItems(listStudioInquiries());
        }}
      />

      <CustomerDrawer
        open={Boolean(drawerCustomer)}
        customer={drawerCustomer}
        artworks={app.artworks}
        artists={app.artists}
        exhibitions={shows}
        canEditMemo={canMutate}
        onClose={() => setDrawerCustomer(null)}
      />
    </Frame>
  );
}
