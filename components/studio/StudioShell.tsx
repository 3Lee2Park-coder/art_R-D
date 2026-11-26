"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { useApp } from "@/components/providers";
import {
  StudioExhibitionProvider,
  useStudioExhibition,
} from "@/components/studio/StudioExhibitionContext";
import {
  STUDIO_NAV_GROUPS,
  STUDIO_NAV_UNCONTRACTED,
  crumbLabel,
  visibleNavItems,
  type StudioNavItem,
} from "@/lib/studio/nav";
import "@/app/studio/studio-shell.css";

function NavLink({
  item,
  pathname,
  selectedExhibitionId,
}: {
  item: StudioNavItem;
  pathname: string;
  selectedExhibitionId: string | null;
}) {
  const href = item.href(selectedExhibitionId);
  const active = item.match(pathname);
  return (
    <Link href={href} data-active={active ? "true" : "false"}>
      <span className="ico">{item.ico}</span>
      <span>{item.label}</span>
    </Link>
  );
}

function StudioShellInner({ children }: { children: React.ReactNode }) {
  const app = useApp();
  const pathname = usePathname();
  const { selectedExhibitionId, setSelectedExhibitionId } = useStudioExhibition();
  const gallery = app.galleries.find((g) => g.id === app.myGalleryId);
  const shows = useMemo(
    () => app.exhibitions.filter((e) => e.galleryId === app.myGalleryId),
    [app.exhibitions, app.myGalleryId],
  );
  const uncontracted =
    app.role === "gallery-uncontracted" || gallery?.contractState === "uncontracted";
  const ended = app.role === "gallery-ended" || gallery?.contractState === "ended";
  const initial = gallery?.initial || gallery?.name?.slice(0, 1) || "G";

  return (
    <div className="studio-app">
      <aside className="studio-sidebar">
        <div className="studio-brand">
          <div className="studio-brand-mark" aria-hidden>
            R
          </div>
          <div>
            <strong>RestArt</strong>
            <small>GALLERY INTELLIGENCE</small>
          </div>
        </div>

        {uncontracted ? (
          <nav className="studio-nav" aria-label="스튜디오">
            {visibleNavItems(STUDIO_NAV_UNCONTRACTED, ended).map((item) => (
              <NavLink
                key={item.id}
                item={item}
                pathname={pathname}
                selectedExhibitionId={selectedExhibitionId}
              />
            ))}
          </nav>
        ) : (
          <>
            {STUDIO_NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <div className="studio-nav-label">{group.label}</div>
                <nav className="studio-nav" aria-label={group.label}>
                  {visibleNavItems(group.items, ended).map((item) => (
                    <NavLink
                      key={item.id}
                      item={item}
                      pathname={pathname}
                      selectedExhibitionId={selectedExhibitionId}
                    />
                  ))}
                </nav>
              </div>
            ))}
          </>
        )}

        <div className="studio-side-bottom">
          <div className="studio-gallery-profile">
            <div className="studio-avatar">{initial}</div>
            <div>
              <b>{gallery?.name ?? "갤러리"}</b>
              <small>갤러리 관리자</small>
            </div>
          </div>
          <button type="button" className="studio-logout" onClick={() => app.logout()}>
            로그아웃
          </button>
        </div>
      </aside>

      <div className="studio-main">
        <header className="studio-topbar">
          <div className="studio-crumb">
            {gallery?.name ?? "갤러리"}　/　<b>{crumbLabel(pathname)}</b>
          </div>
          <div className="studio-top-actions">
            {!uncontracted && shows.length > 0 ? (
              <select
                className="studio-select"
                aria-label="전시 선택"
                value={selectedExhibitionId ?? ""}
                onChange={(e) => setSelectedExhibitionId(e.target.value)}
              >
                {shows.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </header>
        <div className="studio-content">{children}</div>
      </div>
    </div>
  );
}

export function StudioShell({ children }: { children: React.ReactNode }) {
  const app = useApp();
  const shows = useMemo(
    () => app.exhibitions.filter((e) => e.galleryId === app.myGalleryId),
    [app.exhibitions, app.myGalleryId],
  );
  return (
    <StudioExhibitionProvider shows={shows}>
      <StudioShellInner>{children}</StudioShellInner>
    </StudioExhibitionProvider>
  );
}
