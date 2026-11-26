"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  pickDefaultExhibitionId,
  resolveSelectedExhibitionId,
} from "@/lib/studio/nav";
import { KEYS } from "@/lib/storage";
import type { Exhibition } from "@/lib/types";

type StudioExhibitionContextValue = {
  selectedExhibitionId: string | null;
  setSelectedExhibitionId: (id: string) => void;
  hydrated: boolean;
};

const StudioExhibitionContext = createContext<StudioExhibitionContextValue | null>(
  null,
);

function pathExhibitionId(pathname: string): string | null {
  return (
    pathname.match(/^\/studio\/reports\/([^/]+)/)?.[1] ??
    pathname.match(/^\/studio\/interests\/([^/]+)/)?.[1] ??
    pathname.match(/^\/studio\/spaces\/([^/]+)/)?.[1] ??
    pathname.match(/^\/studio\/insights\/([^/]+)/)?.[1] ??
    pathname.match(/^\/studio\/exhibitions\/([^/]+)\/customers/)?.[1] ??
    null
  );
}

export function StudioExhibitionProvider({
  shows,
  children,
}: {
  shows: Exhibition[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [storedExId, setStoredExId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setStoredExId(localStorage.getItem(KEYS.studioExhibitionId));
    setHydrated(true);
  }, []);

  const selectedExhibitionId = useMemo(() => {
    if (!hydrated) {
      // hydrate 전에는 storage를 기본값으로 덮지 않기 위해 path만 반영
      const fromPath = pathExhibitionId(pathname);
      if (fromPath && shows.some((e) => e.id === fromPath)) return fromPath;
      return pickDefaultExhibitionId(shows);
    }
    return resolveSelectedExhibitionId(shows, storedExId, pathname);
  }, [hydrated, shows, storedExId, pathname]);

  // 경로에 전시 ID가 있으면 storage에 반영. 기본값(pickDefault)만으로는 쓰지 않음.
  useEffect(() => {
    if (!hydrated) return;
    const fromPath = pathExhibitionId(pathname);
    if (!fromPath || !shows.some((e) => e.id === fromPath)) return;
    if (storedExId === fromPath) return;
    localStorage.setItem(KEYS.studioExhibitionId, fromPath);
    setStoredExId(fromPath);
  }, [hydrated, pathname, shows, storedExId]);

  const setSelectedExhibitionId = useCallback(
    (id: string) => {
      if (!shows.some((e) => e.id === id)) return;
      localStorage.setItem(KEYS.studioExhibitionId, id);
      setStoredExId(id);
      if (pathname.startsWith("/studio/reports/")) {
        router.push(`/studio/reports/${id}`);
        return;
      }
      if (pathname.startsWith("/studio/interests/")) {
        router.push(`/studio/interests/${id}`);
        return;
      }
      if (pathname.startsWith("/studio/spaces/")) {
        router.push(`/studio/spaces/${id}`);
        return;
      }
      if (pathname.startsWith("/studio/insights/")) {
        router.push(`/studio/insights/${id}`);
        return;
      }
      if (/\/studio\/exhibitions\/[^/]+\/customers/.test(pathname)) {
        router.push(`/studio/exhibitions/${id}/customers`);
      }
    },
    [shows, pathname, router],
  );

  const value = useMemo(
    () => ({ selectedExhibitionId, setSelectedExhibitionId, hydrated }),
    [selectedExhibitionId, setSelectedExhibitionId, hydrated],
  );

  return (
    <StudioExhibitionContext.Provider value={value}>
      {children}
    </StudioExhibitionContext.Provider>
  );
}

export function useStudioExhibition(): StudioExhibitionContextValue {
  const ctx = useContext(StudioExhibitionContext);
  if (!ctx) {
    throw new Error("useStudioExhibition requires StudioExhibitionProvider");
  }
  return ctx;
}

/** Provider 밖(테스트·비스튜디오)에서 안전하게 읽기 */
export function useStudioExhibitionOptional(): StudioExhibitionContextValue | null {
  return useContext(StudioExhibitionContext);
}
