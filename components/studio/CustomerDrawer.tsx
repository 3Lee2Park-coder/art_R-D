"use client";

import { useEffect, useState } from "react";
import type { GalleryCustomerDetail } from "@/lib/leaflet/customersFromSource";
import { formatDate } from "@/lib/format";
import {
  getCustomerMemo,
  setCustomerMemo,
} from "@/lib/studio/customerMemos";
import type { Artist, Artwork, Exhibition } from "@/lib/types";
import { StudioDrawer } from "@/components/studio/StudioDrawer";

function titleOf(artworks: Artwork[], id: string) {
  return artworks.find((a) => a.id === id)?.title ?? id;
}

function imageOf(artworks: Artwork[], id: string) {
  return artworks.find((a) => a.id === id)?.imageUrl ?? null;
}

function artistOf(artworks: Artwork[], artists: Artist[], id: string) {
  const a = artworks.find((x) => x.id === id);
  return a ? artists.find((x) => x.id === a.artistId)?.name ?? "" : "";
}

export function CustomerDrawer({
  open,
  customer,
  artworks,
  artists,
  exhibitions,
  canEditMemo,
  onClose,
}: {
  open: boolean;
  customer: GalleryCustomerDetail | null;
  artworks: Artwork[];
  artists: Artist[];
  exhibitions: Exhibition[];
  canEditMemo: boolean;
  onClose: () => void;
}) {
  const [memo, setMemo] = useState("");

  useEffect(() => {
    if (!customer) {
      setMemo("");
      return;
    }
    setMemo(getCustomerMemo(customer.customerId));
  }, [customer]);

  if (!customer) {
    return <StudioDrawer open={open} onClose={onClose}>{null}</StudioDrawer>;
  }

  const recordedIds = new Set<string>();
  for (const i of customer.interests) recordedIds.add(i.artworkId);
  for (const s of customer.similarArtworks) recordedIds.add(s.artworkId);
  for (const r of customer.recommendations) recordedIds.add(r.artworkId);

  const interestIds = [...new Set(customer.interests.map((i) => i.artworkId))];
  const firstVisit =
    customer.visits
      .map((v) => v.recordedAt)
      .filter(Boolean)
      .sort()[0] ?? null;

  const exhibitionTitle = (id: string) =>
    exhibitions.find((e) => e.id === id)?.title ?? "전시";

  return (
    <StudioDrawer open={open} onClose={onClose}>
      <div className="drawer-head">
        <div>
          <span className="badge">연락처 확인</span>
          <h2>{customer.name?.trim() || "이름 없음"}</h2>
          <p>
            {customer.customerId}
            {firstVisit ? ` · 첫 방문 ${formatDate(firstVisit.slice(0, 10))}` : ""}
          </p>
        </div>
        <button type="button" className="drawer-close" onClick={onClose} aria-label="닫기">
          ✕
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-box">
          <small>전시 방문</small>
          <b>{customer.visits.length}회</b>
        </div>
        <div className="detail-box">
          <small>기록 작품</small>
          <b>{recordedIds.size}점</b>
        </div>
        <div className="detail-box">
          <small>관심 작품</small>
          <b>{interestIds.length}점</b>
        </div>
        <div className="detail-box">
          <small>문의</small>
          <b>{customer.inquiries.length}건</b>
        </div>
      </div>

      <div className="drawer-section">
        <h3>연락 정보</h3>
        <div className="detail-grid">
          <div className="detail-box">
            <small>이메일</small>
            <b>{customer.emails[0] || "미등록"}</b>
          </div>
          <div className="detail-box">
            <small>전화번호</small>
            <b>{customer.phones[0] || "미등록"}</b>
          </div>
        </div>
      </div>

      <div className="drawer-section">
        <h3>전시 방문 이력 · 전체 기간</h3>
        {customer.visits.length === 0 ? (
          <p className="studio-empty">연결된 방문 이력이 없습니다.</p>
        ) : (
          customer.visits.map((v) => {
            const interests = customer.interests
              .filter((i) => i.exhibitionId === v.exhibitionId)
              .map((i) => titleOf(artworks, i.artworkId));
            return (
              <div className="timeline-item" key={`${v.leafletId}-${v.recordedAt}`}>
                <div>
                  <b>{v.exhibitionTitle || exhibitionTitle(v.exhibitionId)}</b>
                  <p>
                    {v.recordedAt
                      ? formatDate(v.recordedAt.slice(0, 10))
                      : "—"}{" "}
                    · {v.leafletId}
                  </p>
                  <small>
                    관심: {interests.length ? interests.join(", ") : "없음"}
                  </small>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="drawer-section">
        <h3>관심 작품 목록</h3>
        {interestIds.length === 0 ? (
          <p className="studio-empty">관심 등록한 작품이 없습니다.</p>
        ) : (
          interestIds.map((id) => {
            const img = imageOf(artworks, id);
            return (
              <div className="rank-row" key={id}>
                {img ? (
                   
                  <img className="work-thumb" src={img} alt="" />
                ) : (
                  <div className="work-thumb" />
                )}
                <div>
                  <b>{titleOf(artworks, id)}</b>
                  <small className="text-mute">
                    {artistOf(artworks, artists, id)}
                  </small>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="drawer-section">
        <h3>가장 닮은 작품 추천 이력</h3>
        {customer.similarArtworks.length === 0 ? (
          <p className="studio-empty">추천 이력이 없습니다.</p>
        ) : (
          customer.similarArtworks.map((s) => {
            const img = imageOf(artworks, s.artworkId);
            return (
              <div className="timeline-item" key={`${s.leafletId}-${s.artworkId}`}>
                {img ? (
                   
                  <img className="work-thumb" src={img} alt="" />
                ) : null}
                <div>
                  <b>{titleOf(artworks, s.artworkId)}</b>
                  <p>{exhibitionTitle(s.exhibitionId)}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="drawer-section">
        <h3>동의 상태</h3>
        <div className="detail-grid">
          <div className="detail-box">
            <small>문의 처리 목적의 동의</small>
            <b>
              {customer.consentContact == null
                ? "—"
                : customer.consentContact
                  ? "확인"
                  : "미확인"}
            </b>
          </div>
          <div className="detail-box">
            <small>마케팅 목적의 별도 동의</small>
            <b>
              {customer.consentNews == null
                ? "—"
                : customer.consentNews
                  ? "동의"
                  : "미동의"}
            </b>
          </div>
        </div>
      </div>

      <div className="drawer-section">
        <h3>문의 이력 · 전체 기간</h3>
        {customer.inquiries.length === 0 ? (
          <p className="studio-empty">문의 이력이 없습니다.</p>
        ) : (
          customer.inquiries.map((q) => (
            <div className="timeline-item" key={q.id}>
              <div>
                <b>{q.id}</b>
                <p>
                  {q.createdAt ? formatDate(q.createdAt.slice(0, 10)) : "—"} ·{" "}
                  {exhibitionTitle(q.exhibitionId)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="drawer-section">
        <h3>갤러리 내부 메모</h3>
        <textarea
          value={memo}
          readOnly={!canEditMemo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="내부 참고사항"
        />
        {canEditMemo ? (
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginTop: 8 }}
            onClick={() => setCustomerMemo(customer.customerId, memo)}
          >
            메모 저장
          </button>
        ) : null}
      </div>
    </StudioDrawer>
  );
}
