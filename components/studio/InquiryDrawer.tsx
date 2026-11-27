"use client";

import { useEffect, useState } from "react";
import type { Inquiry } from "@/lib/leaflet/inquiry";
import { updateInquiry } from "@/lib/leaflet/inquiry";
import type { InquiryStatus } from "@/lib/leaflet/inquiryStatus";
import { INQUIRY_STATUSES } from "@/lib/leaflet/inquiryStatus";
import { formatDate } from "@/lib/format";
import { LOCALE_INBOX_TAGS } from "@/lib/i18n/locale";
import {
  getInquiryFollowUp,
  setInquiryFollowUp,
} from "@/lib/studio/inquiryFollowUp";
import type { Artist, Artwork } from "@/lib/types";
import { StudioDrawer } from "@/components/studio/StudioDrawer";

export function InquiryDrawer({
  open,
  inquiry,
  customerName,
  customerId,
  customerEmail,
  customerPhone,
  artworks,
  artists,
  canMutate,
  onClose,
  onOpenCustomer,
  onSaved,
}: {
  open: boolean;
  inquiry: Inquiry | null;
  customerName: string | null;
  customerId: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  artworks: Artwork[];
  artists: Artist[];
  canMutate: boolean;
  onClose: () => void;
  onOpenCustomer: (customerId: string) => void;
  onSaved: (inquiry: Inquiry) => void;
}) {
  const [status, setStatus] = useState<InquiryStatus>("신규");
  const [due, setDue] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!inquiry) return;
    setStatus(inquiry.status);
    const fu = getInquiryFollowUp(inquiry.id);
    setDue(fu.due);
    setNote(fu.note);
  }, [inquiry]);

  if (!inquiry) {
    return <StudioDrawer open={open} onClose={onClose}>{null}</StudioDrawer>;
  }

  const artId = inquiry.inquiredArtworkIds[0];
  const art = artId ? artworks.find((a) => a.id === artId) : null;
  const artistName = art
    ? artists.find((a) => a.id === art.artistId)?.name ?? null
    : null;

  function save() {
    if (!canMutate) return;
    const next = updateInquiry(inquiry!.id, { status });
    setInquiryFollowUp(inquiry!.id, { due, note });
    if (next) onSaved(next);
  }

  return (
    <StudioDrawer open={open} onClose={onClose}>
      <div className="drawer-head">
        <div>
          <h2>작품 문의</h2>
          <p>
            {formatDate(inquiry.createdAt.slice(0, 10))} 접수
            {inquiry.locale && LOCALE_INBOX_TAGS[inquiry.locale]
              ? ` · ${LOCALE_INBOX_TAGS[inquiry.locale]}`
              : ""}
          </p>
        </div>
        <button type="button" className="drawer-close" onClick={onClose} aria-label="닫기">
          ✕
        </button>
      </div>

      <div className="studio-section-card" style={{ boxShadow: "none", padding: 12 }}>
        <div className="rank-row" style={{ border: 0, padding: 0 }}>
          {art?.imageUrl ? (
             
            <img className="work-thumb" src={art.imageUrl} alt="" />
          ) : (
            <div className="work-thumb" />
          )}
          <div>
            <b>{art?.title ?? "작품 정보 없음"}</b>
            <small className="text-mute">
              {[artistName, art?.widthCm != null ? `${art.widthCm}cm` : null]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </div>
        </div>
        {inquiry.message ? (
          <p style={{ fontSize: 10, margin: "10px 0 0", lineHeight: 1.7 }}>
            {inquiry.message}
          </p>
        ) : null}
      </div>

      <div className="drawer-section">
        <h3>문의 고객</h3>
        <div className="person-cell" style={{ marginBottom: 8 }}>
          <div className="mini-avatar">
            {(customerName || inquiry.name || "?").slice(0, 1)}
          </div>
          <div>
            <b>{customerName || inquiry.name}</b>
            <div className="text-mute" style={{ fontSize: 10 }}>
              {[customerEmail, customerPhone].filter(Boolean).join(" · ") ||
                inquiry.contactValue}
            </div>
          </div>
        </div>
        <div className="detail-box">
          <small>문의 응답 동의</small>
          <b>{inquiry.consentContact ? "확인" : "미확인"}</b>
        </div>
      </div>

      <div className="drawer-section">
        <h3>문의 처리</h3>
        <div className="field">
          <label htmlFor="qStatus">진행 상태</label>
          <select
            id="qStatus"
            value={status}
            disabled={!canMutate}
            onChange={(e) => setStatus(e.target.value as InquiryStatus)}
          >
            {INQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="qOwner">담당자</label>
          <select id="qOwner" disabled value="미배정">
            <option value="미배정">미배정</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="qDue">다음 연락일</label>
          <input
            id="qDue"
            type="date"
            value={due}
            disabled={!canMutate}
            onChange={(e) => setDue(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="qNote">처리 메모</label>
          <textarea
            id="qNote"
            placeholder="문의 응대 내용과 다음 조치를 기록하세요."
            value={note}
            disabled={!canMutate}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        {canMutate ? (
          <button type="button" className="btn btn-primary" onClick={save}>
            문의 상태 및 후속 일정 저장
          </button>
        ) : null}
      </div>

      <div className="drawer-section">
        <h3>고객 관계 연결</h3>
        {customerId ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onOpenCustomer(customerId)}
          >
            고객 프로필 열기
          </button>
        ) : (
          <p className="studio-empty">연결된 고객 프로필이 없습니다.</p>
        )}
      </div>
    </StudioDrawer>
  );
}
