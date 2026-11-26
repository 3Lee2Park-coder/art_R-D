"use client";

import { useState } from "react";
import {
  registerManualCustomer,
  type RegisterManualCustomerResult,
} from "@/lib/studio/manualCustomers";
import { setCustomerMemo } from "@/lib/studio/customerMemos";

export function NewCustomerModal({
  open,
  onClose,
  onRegistered,
}: {
  open: boolean;
  onClose: () => void;
  onRegistered: (result: Extract<RegisterManualCustomerResult, { ok: true }>) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [memo, setMemo] = useState("");
  const [consentContact, setConsentContact] = useState(false);
  const [consentNews, setConsentNews] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function submit() {
    const result = registerManualCustomer({
      name,
      email,
      phone,
      consentContact,
      consentNews,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (memo.trim()) setCustomerMemo(result.customerId, memo);
    setName("");
    setEmail("");
    setPhone("");
    setMemo("");
    setConsentContact(false);
    setConsentNews(false);
    setError(null);
    onRegistered(result);
    onClose();
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="studio-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-customer-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="new-customer-title">고객 수동 등록</h2>
        <div className="field">
          <label htmlFor="newCName">고객 이름 *</label>
          <input
            id="newCName"
            autoComplete="name"
            placeholder="고객 이름을 입력하세요"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="newCEmail">이메일</label>
          <input
            id="newCEmail"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="newCPhone">전화번호</label>
          <input
            id="newCPhone"
            type="tel"
            autoComplete="tel"
            placeholder="010-0000-0000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="newCMemo">갤러리 내부 메모</label>
          <textarea
            id="newCMemo"
            placeholder="고객과의 첫 접점, 관심 작가·작품, 소개 경로 등 내부 참고사항을 기록하세요."
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
        </div>
        <label className="checkline">
          <input
            type="checkbox"
            checked={consentContact}
            onChange={(e) => setConsentContact(e.target.checked)}
          />
          <span>문의 답변을 위한 연락 목적을 확인했습니다.</span>
        </label>
        <label className="checkline">
          <input
            type="checkbox"
            checked={consentNews}
            onChange={(e) => setConsentNews(e.target.checked)}
          />
          <span>다음 전시 소식 수신에 대한 별도 동의를 확인했습니다.</span>
        </label>
        <p className="form-hint">
          이메일 또는 전화번호 중 하나 이상을 입력해 주세요. 동의 항목은 실제 동의
          근거가 확인된 경우에만 체크합니다. 내부 메모는 고객에게 노출되지 않습니다.
        </p>
        {error ? <p className="form-hint" style={{ color: "var(--studio-red-ink)" }}>{error}</p> : null}
        <button type="button" className="btn btn-primary" onClick={submit}>
          고객 등록
        </button>
      </div>
    </div>
  );
}
