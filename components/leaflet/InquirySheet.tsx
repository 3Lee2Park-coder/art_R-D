"use client";

import { useMemo, useState } from "react";
import { useLeafletLocale } from "@/components/leaflet/LeafletLocaleContext";
import { leafletPillStyle, type LeafletTheme } from "@/components/leaflet/theme";
import type { LeafletLocale } from "@/lib/i18n/locale";
import {
  submitInquiry,
  validateInquiryForm,
  type ContactMethod,
  type InquiryFormInput,
} from "@/lib/leaflet/inquiry";
import { t, type UiKey } from "@/lib/leaflet/i18n/messages";
import { interestIdsFromWorks } from "@/lib/leaflet/interest";
import { useApp } from "@/components/providers";
import type { Role } from "@/lib/types";

const ERR_TO_KEY: Record<string, UiKey> = {
  "이름을 입력해 주세요.": "errName",
  "연락 수단을 골라 주세요.": "errMethod",
  "이메일을 입력해 주세요.": "errEmail",
  "연락처를 입력해 주세요.": "errPhone",
  "문의 답변을 위한 연락에 동의해 주세요.": "errConsent",
};

function localizeError(locale: LeafletLocale, message: string) {
  const key = ERR_TO_KEY[message];
  return key ? t(locale, key) : message;
}

export function InquirySheet({
  open,
  onClose,
  theme,
  leafletId,
  exhibitionId,
  inquiredArtworkIds,
  artworkTitles,
  role,
}: {
  open: boolean;
  onClose: () => void;
  theme: LeafletTheme;
  leafletId: string;
  exhibitionId: string;
  inquiredArtworkIds: string[];
  artworkTitles: Record<string, string>;
  role: Role;
}) {
  const app = useApp();
  const locale = useLeafletLocale();
  const [name, setName] = useState("");
  const [contactMethod, setContactMethod] = useState<ContactMethod | null>(null);
  const [contactValue, setContactValue] = useState("");
  const [message, setMessage] = useState("");
  const [consentContact, setConsentContact] = useState(false);
  const [consentNews, setConsentNews] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const interestIds = useMemo(
    () => (open ? interestIdsFromWorks(app.interestWorks, leafletId) : []),
    [open, leafletId, app.interestWorks],
  );

  function clearError(...koMessages: string[]) {
    setError((prev) => {
      if (!prev) return prev;
      const localized = koMessages.map((m) => localizeError(locale, m));
      return localized.includes(prev) ? null : prev;
    });
  }

  if (!open) return null;

  function resetAndClose() {
    setName("");
    setContactMethod(null);
    setContactValue("");
    setMessage("");
    setConsentContact(false);
    setConsentNews(false);
    setError(null);
    setDone(false);
    onClose();
  }

  function send() {
    const form: InquiryFormInput = {
      name,
      contactMethod,
      contactValue,
      message,
      consentContact,
      consentNews,
    };
    const clientError = validateInquiryForm(form);
    if (clientError) {
      setError(localizeError(locale, clientError));
      return;
    }
    const result = submitInquiry({
      form,
      leafletId,
      exhibitionId,
      inquiredArtworkIds,
      role,
      locale,
    });
    if (!result.ok) {
      setError(localizeError(locale, result.error));
      return;
    }
    setError(null);
    setDone(true);
  }

  const fieldStyle = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: `1px solid ${theme.border}`,
    background: "transparent",
    color: theme.text,
    fontSize: "0.875rem",
  } as const;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: "rgba(0,0,0,0.45)" }}
      role="dialog"
      aria-modal="true"
      aria-label={t(locale, "inquiryTitle")}
    >
      <div
        className="flex max-h-[90svh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl"
        style={{ background: theme.bg, color: theme.text }}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
          {done ? (
            <>
              <p className="m-0 text-[16px] font-medium">{t(locale, "inquiryDone")}</p>
              <button
                type="button"
                className="inline-flex h-11 w-full items-center justify-center text-[15px] font-semibold"
                style={leafletPillStyle(theme, "primary")}
                onClick={resetAndClose}
              >
                {t(locale, "inquiryConfirm")}
              </button>
            </>
          ) : (
            <>
              <h2 className="m-0 text-[18px] font-semibold">{t(locale, "inquiryTitle")}</h2>

              <label className="flex flex-col gap-1.5 text-[13px]">
                {t(locale, "inquiryName")}
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (e.target.value.trim()) {
                      clearError("이름을 입력해 주세요.");
                    }
                  }}
                  style={fieldStyle}
                  autoComplete="name"
                />
              </label>

              <div className="flex flex-col gap-2">
                <p className="m-0 text-[13px]">{t(locale, "inquiryContact")}</p>
                <div className="flex gap-2">
                  {(
                    [
                      ["email", "inquiryEmail"],
                      ["phone", "inquiryPhone"],
                    ] as const
                  ).map(([value, key]) => (
                    <button
                      key={value}
                      type="button"
                      className="inline-flex h-9 flex-1 items-center justify-center text-[13px] font-medium"
                      style={leafletPillStyle(
                        theme,
                        contactMethod === value ? "primary" : "secondary",
                      )}
                      onClick={() => {
                        setContactMethod(value);
                        setContactValue("");
                        clearError("연락 수단을 골라 주세요.");
                      }}
                    >
                      {t(locale, key)}
                    </button>
                  ))}
                </div>
                {contactMethod ? (
                  <input
                    value={contactValue}
                    onChange={(e) => {
                      setContactValue(e.target.value);
                      if (e.target.value.trim()) {
                        clearError(
                          "이메일을 입력해 주세요.",
                          "연락처를 입력해 주세요.",
                        );
                      }
                    }}
                    style={fieldStyle}
                    type={contactMethod === "email" ? "email" : "tel"}
                    autoComplete={contactMethod === "email" ? "email" : "tel"}
                    placeholder={
                      contactMethod === "email"
                        ? t(locale, "inquiryEmail")
                        : t(locale, "inquiryPhone")
                    }
                  />
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <p className="m-0 text-[13px]">{t(locale, "inquiryWorks")}</p>
                <ul className="m-0 list-none p-0 text-[14px]">
                  {inquiredArtworkIds.map((id) => (
                    <li key={id}>{artworkTitles[id] ?? id}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-1.5">
                <p className="m-0 text-[13px]">{t(locale, "inquiryInterests")}</p>
                {interestIds.length === 0 ? (
                  <p className="m-0 text-[14px]" style={{ color: theme.aux }}>
                    {t(locale, "inquiryNone")}
                  </p>
                ) : (
                  <ul className="m-0 list-none p-0 text-[14px]">
                    {interestIds.map((id) => (
                      <li key={id}>{artworkTitles[id] ?? id}</li>
                    ))}
                  </ul>
                )}
              </div>

              <label className="flex flex-col gap-1.5 text-[13px]">
                {t(locale, "inquiryMessage")}
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  style={{ ...fieldStyle, resize: "vertical" }}
                />
              </label>

              <label className="flex items-start gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={consentContact}
                  onChange={(e) => {
                    setConsentContact(e.target.checked);
                    if (e.target.checked) {
                      clearError("문의 답변을 위한 연락에 동의해 주세요.");
                    }
                  }}
                  className="mt-0.5"
                />
                <span>{t(locale, "inquiryConsentContact")}</span>
              </label>
              <label className="flex items-start gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={consentNews}
                  onChange={(e) => setConsentNews(e.target.checked)}
                  className="mt-0.5"
                />
                <span>{t(locale, "inquiryConsentNews")}</span>
              </label>

              {error ? (
                <p className="m-0 text-[13px]" style={{ color: theme.text }}>
                  {error}
                </p>
              ) : null}

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  className="inline-flex h-11 w-full items-center justify-center text-[15px] font-semibold"
                  style={leafletPillStyle(theme, "primary")}
                  onClick={send}
                >
                  {t(locale, "inquirySend")}
                </button>
                <button
                  type="button"
                  className="inline-flex h-11 w-full items-center justify-center text-[15px] font-medium"
                  style={leafletPillStyle(theme, "secondary")}
                  onClick={resetAndClose}
                >
                  {t(locale, "inquiryClose")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
