"use client";

import { useParams } from "next/navigation";
import { LeafletLocaleProvider } from "@/components/leaflet/LeafletLocaleContext";
import { SharePreview } from "@/components/leaflet/SharePreview";
import { useApp } from "@/components/providers";
import { PageTitle } from "@/components/ui";
import { oneParam } from "@/lib/format";

export default function SharePage() {
  const id = oneParam(useParams<{ leafletId: string }>().leafletId);
  const app = useApp();
  const leaflet = app.findLeaflet(id);

  if (!leaflet) {
    return (
      <div className="mx-auto leaflet-col py-8">
        <PageTitle title="공유하기" />
        <p>리플릿을 찾을 수 없습니다.</p>
      </div>
    );
  }

  const exhibition = leaflet.exhibitionId
    ? app.exhibitions.find((item) => item.id === leaflet.exhibitionId)
    : undefined;
  const gallery = exhibition?.galleryId
    ? app.galleries.find((item) => item.id === exhibition.galleryId)
    : undefined;
  const title = exhibition?.title ?? leaflet.unregisteredTitle ?? "관람 기록";

  return (
    <LeafletLocaleProvider locale={leaflet.locale}>
      <SharePreview
        leaflet={leaflet}
        exhibitionTitle={title}
        galleryName={gallery?.name ?? exhibition?.venue ?? ""}
        posterUrl={exhibition?.posterUrl}
        themeColorName={leaflet.themeColor ?? exhibition?.themeColorName}
      />
    </LeafletLocaleProvider>
  );
}
