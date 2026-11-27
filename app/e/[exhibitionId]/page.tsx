"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { oneParam } from "@/lib/format";

/** 공유 QR 짧은 경로 → 전시 입장 [5q] */
export default function ShortExhibitionEntryPage() {
  const id = oneParam(useParams<{ exhibitionId: string }>().exhibitionId);
  const search = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const qs = new URLSearchParams(search.toString());
    if (!qs.get("from")) qs.set("from", "share");
    router.replace(`/exhibitions/${id}?${qs.toString()}`);
  }, [id, router, search]);

  return null;
}
