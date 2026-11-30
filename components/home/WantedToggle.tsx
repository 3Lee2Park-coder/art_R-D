"use client";

import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers";
import { HOME_COPY } from "@/components/home/homeCopy";
import {
  exhibitionStatus,
  wantedAction,
  type HomeExhibitionStatus,
} from "@/lib/home/status";
import { KEYS } from "@/lib/storage";
import type { Leaflet } from "@/lib/types";

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden
      className="wanted-toggle-heart"
    >
      <path
        d="M12 21s-7.2-4.35-9.6-8.1C.6 9.9 1.5 6.6 4.5 5.25 6.45 4.35 8.7 4.95 10.05 6.6L12 8.85l1.95-2.25c1.35-1.65 3.6-2.25 5.55-1.35 3 1.35 3.9 4.65 2.1 7.65C19.2 16.65 12 21 12 21z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WantedToggle({
  exhibitionId,
  size,
  onSaved,
  leaflets,
}: {
  exhibitionId: string;
  size: "full" | "icon";
  onSaved?: () => void;
  leaflets: Pick<Leaflet, "exhibitionId">[];
}) {
  const app = useApp();
  const router = useRouter();
  const status: HomeExhibitionStatus = exhibitionStatus(
    exhibitionId,
    app.wantedIds,
    leaflets,
  );

  if (status === "visited") {
    return (
      <span
        className={
          size === "full" ? "wanted-visited wanted-visited-full" : "wanted-visited"
        }
      >
        {HOME_COPY.visited}
      </span>
    );
  }

  const on = status === "wanted";
  const label = on ? HOME_COPY.wantedOn : HOME_COPY.wanted;

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (wantedAction(app.role) === "login") {
      localStorage.setItem(KEYS.returnTo, "/");
      router.push("/login");
      return;
    }
    const wasWanted = app.wantedIds.includes(exhibitionId);
    app.toggleWanted(exhibitionId);
    if (!wasWanted) onSaved?.();
  }

  if (size === "icon") {
    return (
      <button
        type="button"
        className={`wanted-toggle wanted-toggle-icon${on ? " is-on" : ""}`}
        aria-label={label}
        aria-pressed={on}
        onClick={handleClick}
      >
        <Heart filled={on} />
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`btn wanted-toggle wanted-toggle-full ${on ? "btn-primary is-on" : "btn-secondary"}`}
      aria-label={label}
      aria-pressed={on}
      onClick={handleClick}
    >
      <Heart filled={on} />
      <span>{label}</span>
    </button>
  );
}
