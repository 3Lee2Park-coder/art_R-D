"use client";

import { useEffect } from "react";

export function HomeToast({
  message,
  onDone,
}: {
  message: string | null;
  onDone: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(onDone, 2500);
    return () => window.clearTimeout(t);
  }, [message, onDone]);

  if (!message) return null;

  return (
    <div className="home-toast" role="status" aria-live="polite">
      {message}
    </div>
  );
}
