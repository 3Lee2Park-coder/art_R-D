"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers";
import { Frame } from "@/components/ui";
import { CustomerDrawer } from "@/components/studio/CustomerDrawer";
import { InquiryDrawer } from "@/components/studio/InquiryDrawer";
import { NewCustomerModal } from "@/components/studio/NewCustomerModal";
import { readExhibitionReportSource } from "@/lib/leaflet/exhibitionReportSource";
import type { Inquiry } from "@/lib/leaflet/inquiry";
import { canViewGalleryCustomers } from "@/lib/leaflet/reportAccess";
import { canMutateStudioInquiry } from "@/lib/studioAccess";
import { KEYS } from "@/lib/storage";
import { resolveSelectedExhibitionId } from "@/lib/studio/nav";
import {
  buildHomeKpis,
  buildPriorityInquiries,
  buildRecentActivity,
  buildRelationshipSignal,
  buildTopInterests,
  buildTopRecommended,
  contactsSecuredFromReport,
  inquiriesForExhibition,
} from "@/lib/studio/relationshipHome";
import {
  getStudioGalleryCustomer,
  listStudioExhibitionCustomers,
} from "@/lib/studio/studioCustomers";
import type { GalleryCustomerDetail } from "@/lib/leaflet/customersFromSource";

export default function StudioRelationshipHomePage() {
  const app = useApp();
  const pathname = usePathname();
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
  const canRegister = !ended && allowed;
  const canMutate = canMutateStudioInquiry(app.role, gallery?.contractState);

  const [selectedExId, setSelectedExId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [drawerCustomer, setDrawerCustomer] = useState<GalleryCustomerDetail | null>(null);
  const [drawerInquiry, setDrawerInquiry] = useState<Inquiry | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!app.ready) return;
    const stored = localStorage.getItem(KEYS.studioExhibitionId);
    setSelectedExId(resolveSelectedExhibitionId(shows, stored, pathname));
  }, [app.ready, shows, pathname, tick]);

  const cutoff =
    gallery?.contractState === "ended" ? gallery.contractEndAt : null;
  const exhibitionIds = shows.map((e) => e.id);

  const home = useMemo(() => {
    void tick;
    if (!app.ready || !allowed || !selectedExId || !app.myGalleryId) return null;
    const source = readExhibitionReportSource(selectedExId, undefined, {
      contractEndAt: cutoff,
    });
    const customers = listStudioExhibitionCustomers({
      galleryId: app.myGalleryId,
      exhibitionIds,
      exhibitionId: selectedExId,
      contractEndAt: cutoff,
    });
    const kpis = buildHomeKpis(
      source,
      selectedExId,
      app.myGalleryId,
      exhibitionIds,
      cutoff,
    );
    const secured = contactsSecuredFromReport(source);
    return {
      kpis,
      secured,
      contactsMatch: kpis.contactsConfirmed === secured,
      priority: buildPriorityInquiries(
        selectedExId,
        app.artworks,
        customers,
      ),
      recommended: buildTopRecommended(source, app.artworks, app.artists),
      interests: buildTopInterests(source, app.artworks, app.artists),
      signal: buildRelationshipSignal(source),
      activity: buildRecentActivity(source, app.artworks, app.artists),
      customers,
    };
  }, [
    app.ready,
    allowed,
    selectedExId,
    app.myGalleryId,
    app.artworks,
    app.artists,
    exhibitionIds,
    cutoff,
    tick,
  ]);

  function openCustomer(customerId: string) {
    if (!app.myGalleryId) return;
    const detail = getStudioGalleryCustomer({
      galleryId: app.myGalleryId,
      exhibitionIds,
      contractEndAt: cutoff,
      customerId,
    });
    setDrawerInquiry(null);
    setDrawerCustomer(detail);
  }

  if (!allowed) {
    return (
      <Frame width="utility">
        <div className="page-headline">
          <p className="eyebrow">WORKSPACE</p>
          <h1>갤러리 고객 인텔리전스</h1>
        </div>
        <p className="text-mute">계약 안내에서 확인할 수 있습니다.</p>
      </Frame>
    );
  }

  const kpis = home?.kpis;

  return (
    <Frame width="utility">
      <div className="flex flex-wrap items-start justify-between gap-3 page-headline">
        <div>
          <p className="eyebrow">WORKSPACE</p>
          <h1>갤러리 고객 인텔리전스</h1>
          <p className="lead">
            선택한 전시의 고객 관심·문의와 실제 리플릿 참여 규모를 확인합니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/studio/inquiries" className="btn btn-secondary">
            문의 인박스 보기
          </Link>
          {canRegister ? (
            <button type="button" className="btn btn-primary" onClick={() => setShowNew(true)}>
              ＋ 고객 추가
            </button>
          ) : null}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <small>신규 작품 문의</small>
          <b>{kpis ? `${kpis.newInquiries}건` : "—"}</b>
        </div>
        <div className="kpi-card">
          <small>관심 작품 등록</small>
          <b>{kpis ? `${kpis.interestAdds}건` : "—"}</b>
        </div>
        <div className="kpi-card">
          <small>연락처 확인 고객</small>
          <b>{kpis ? `${kpis.contactsConfirmed}명` : "—"}</b>
        </div>
        <div className="kpi-card">
          <small>작품 기록</small>
          <b>{kpis ? `${kpis.photoRecords}회` : "—"}</b>
        </div>
      </div>

      <div className="section-grid">
        <div className="studio-section-card">
          <h2>먼저 확인할 문의</h2>
          <p className="section-sub">선택 전시의 신규·후속 예정</p>
          {home?.priority.length ? (
            home.priority.map((row) => (
              <div className="priority-item" key={row.inquiry.id}>
                <div className="person-cell" style={{ flex: 1 }}>
                  <div className="mini-avatar">
                    {(row.customerName || "?").slice(0, 1)}
                  </div>
                  <div>
                    <b>{row.customerName || "이름 없음"}</b>
                    <div className="text-mute" style={{ fontSize: 10 }}>
                      {row.artworkTitle}
                    </div>
                  </div>
                </div>
                <span className="status-badge" data-status={row.inquiry.status}>
                  {row.inquiry.status}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setDrawerInquiry(row.inquiry)}
                >
                  확인
                </button>
              </div>
            ))
          ) : (
            <div className="studio-empty">우선 확인할 문의가 없습니다.</div>
          )}
        </div>

        <div className="studio-section-card">
          <h2>가장 많이 추천된 작품</h2>
          <p className="section-sub">리플릿의 “가장 닮은 작품” 기준</p>
          {home?.recommended.length ? (
            home.recommended.map((row, i) => (
              <div className="rank-row" key={row.artworkId}>
                {row.imageUrl ? (
                   
                  <img className="work-thumb" src={row.imageUrl} alt="" />
                ) : (
                  <div className="work-thumb" />
                )}
                <div style={{ flex: 1 }}>
                  <b>
                    {i + 1}. {row.title}
                  </b>
                  <div className="text-mute" style={{ fontSize: 10 }}>
                    {[row.artistName, `관심 ${row.interestCount}회`]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <b>{row.recommendCount}회</b>
                  <div className="text-mute" style={{ fontSize: 10 }}>
                    추천
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="studio-empty">추천 이력이 없습니다.</div>
          )}
        </div>
      </div>

      <div className="section-grid">
        <div className="studio-section-card">
          <h2>작품 관심 TOP</h2>
          <p className="section-sub">관심 등록 이벤트 기준</p>
          {home?.interests.length ? (
            home.interests.map((row, i) => (
              <div className="rank-row" key={row.artworkId}>
                {row.imageUrl ? (
                   
                  <img className="work-thumb" src={row.imageUrl} alt="" />
                ) : (
                  <div className="work-thumb" />
                )}
                <div style={{ flex: 1 }}>
                  <b>
                    {i + 1}. {row.title}
                  </b>
                  <div className="text-mute" style={{ fontSize: 10 }}>
                    {[row.artistName, `기록 ${row.recordCount}회`]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <b>{row.interestCount}</b>
                  <div className="text-mute" style={{ fontSize: 10 }}>
                    관심 등록
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="studio-empty">관심 등록이 없습니다.</div>
          )}
        </div>

        <div className="studio-section-card">
          <h2>리플릿 이후의 관계 신호</h2>
          <p className="section-sub">단계별 데이터</p>
          <div className="flow-steps">
            <div className="flow-step">
              <span className="step-num">01 · 추천</span>
              <b>{home?.signal.recommendTotal ?? 0}</b>
              <small>가장 닮은 작품 노출</small>
            </div>
            <div className="flow-step">
              <span className="step-num">02 · 관심</span>
              <b>
                {home?.signal.interestAfterRecommend == null
                  ? "추정 불가"
                  : home.signal.interestAfterRecommend}
              </b>
              <small>추천 작품 관심 등록</small>
            </div>
            <div className="flow-step">
              <span className="step-num">03 · 문의</span>
              <b>
                {home?.signal.inquiryAfterRecommend == null
                  ? "추정 불가"
                  : home.signal.inquiryAfterRecommend}
              </b>
              <small>추천 작품 문의</small>
            </div>
          </div>
        </div>
      </div>

      <div className="section-grid">
        <div className="studio-section-card">
          <h2>전시 개선 인사이트</h2>
          <p className="section-sub">구역 및 촬영 순서 기반</p>
          {selectedExId ? (
            <Link
              href={`/studio/insights/${selectedExId}`}
              className="btn btn-secondary"
            >
              개선 인사이트 확인
            </Link>
          ) : null}
        </div>
        <div className="studio-section-card">
          <h2>최근 고객 활동</h2>
          <p className="section-sub">선택 전시의 관계 이벤트</p>
          {home?.activity.length ? (
            home.activity.map((row, i) => (
              <div className="activity-row" key={`${row.time}-${i}`}>
                <div>
                  <b>{row.title}</b>
                  {row.detail ? <p className="m-0 text-mute">{row.detail}</p> : null}
                  <small className="text-mute">{row.time.slice(0, 10)}</small>
                </div>
              </div>
            ))
          ) : (
            <div className="studio-empty">최근 활동이 없습니다.</div>
          )}
        </div>
      </div>

      <NewCustomerModal
        open={showNew}
        onClose={() => setShowNew(false)}
        onRegistered={() => setTick((n) => n + 1)}
      />

      <CustomerDrawer
        open={Boolean(drawerCustomer)}
        customer={drawerCustomer}
        artworks={app.artworks}
        artists={app.artists}
        exhibitions={shows}
        canEditMemo={canRegister}
        onClose={() => setDrawerCustomer(null)}
      />

      <InquiryDrawer
        open={Boolean(drawerInquiry)}
        inquiry={drawerInquiry}
        customerName={drawerInquiry?.name ?? null}
        customerId={
          drawerInquiry && home
            ? home.priority.find((p) => p.inquiry.id === drawerInquiry.id)
                ?.customerId ?? null
            : null
        }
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
        onOpenCustomer={(id) => openCustomer(id)}
        onSaved={(inq) => {
          setDrawerInquiry(inq);
          setTick((n) => n + 1);
        }}
      />
    </Frame>
  );
}

/** 테스트·디버그용: 선택 전시 문의 수 */
export function __debugInquiryCount(exhibitionId: string) {
  return inquiriesForExhibition(exhibitionId).length;
}
