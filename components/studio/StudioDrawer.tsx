"use client";

import type { ReactNode } from "react";

export function StudioDrawer({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <>
      <button
        type="button"
        className="drawer-backdrop"
        aria-label="닫기"
        onClick={onClose}
      />
      <aside className="studio-drawer" role="dialog" aria-modal="true">
        {children}
      </aside>
    </>
  );
}
