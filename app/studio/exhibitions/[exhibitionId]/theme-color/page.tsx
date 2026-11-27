"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { resolveLeafletTheme } from "@/components/leaflet/theme";
import { useApp } from "@/components/providers";
import { ThemeColorPicker } from "@/components/studio/ThemeColorPicker";
import { Frame, PageTitle, SectionHeader } from "@/components/ui";
import { themeColorNameForExhibition } from "@/lib/leaflet/exhibitionTheme";
import { oneParam } from "@/lib/format";

export default function ExhibitionThemeColorPage() {
  const id = oneParam(useParams<{ exhibitionId: string }>().exhibitionId);
  const app = useApp();
  const exhibition = app.exhibitions.find(
    (item) => item.id === id && item.galleryId === app.myGalleryId,
  );

  const selectedName = exhibition
    ? themeColorNameForExhibition(id, exhibition.themeColorName)
    : "";
  const theme = resolveLeafletTheme(selectedName);

  if (!exhibition) {
    return (
      <Frame width="utility">
        <PageTitle title="전시 테마 색상" />
        <p>전시를 찾을 수 없습니다.</p>
      </Frame>
    );
  }

  return (
    <Frame width="utility">
      <PageTitle title={exhibition.title} kicker="전시 테마 색상" />

      <div className="mt-2">
        <SectionHeader title="전시 테마 색상" />
        {!selectedName ? (
          <p className="mb-4 text-[14px]">테마 색상이 없습니다.</p>
        ) : (
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span
              className="inline-block h-10 w-10 shrink-0 rounded-sm border border-hairline"
              style={{ background: theme.bg }}
              aria-hidden
            />
            <div>
              <p className="m-0 text-[15px] font-semibold">
                {theme.name}{" "}
                <span className="ml-1 rounded-sm bg-ink/10 px-1.5 py-0.5 text-[12px] font-medium">
                  선택
                </span>
              </p>
              <p className="m-0 text-[13px] text-mute">
                RGB {theme.color.r}, {theme.color.g}, {theme.color.b} · {theme.color.hex}
              </p>
            </div>
          </div>
        )}

        <ThemeColorPicker selectedName={selectedName} onPick={() => {}} disabled />
      </div>

      <div className="mt-10">
        <SectionHeader title="리플릿 미리보기" />
        <div
          className="mx-auto w-full max-w-[220px] rounded-sm p-4"
          style={{ background: theme.bg, color: theme.text }}
        >
          <p className="m-0 text-[11px] font-semibold tracking-tight" style={{ color: theme.text }}>
            RestArt
          </p>
          <div
            className="my-3 flex aspect-[3/4] items-center justify-center"
            style={{ border: `1px solid ${theme.border}`, background: `${theme.text}10` }}
          >
            <span className="text-[11px]" style={{ color: theme.aux }}>
              카드 1
            </span>
          </div>
          <p className="m-0 text-[17px] font-bold leading-tight">경이 몰입가</p>
          <p className="mt-1 m-0 text-[12px] leading-snug" style={{ color: theme.aux }}>
            {exhibition.title}
          </p>
        </div>
      </div>

      <p className="mt-8">
        <Link href="/studio/exhibitions" className="link">
          내 전시
        </Link>
      </p>
    </Frame>
  );
}
