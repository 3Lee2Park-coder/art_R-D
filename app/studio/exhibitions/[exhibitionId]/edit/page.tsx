"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { resolveLeafletTheme } from "@/components/leaflet/theme";
import { useApp } from "@/components/providers";
import { Frame, PageTitle } from "@/components/ui";
import { compressImageFile } from "@/lib/leaflet/compressImage";
import { themeColorNameForExhibition } from "@/lib/leaflet/exhibitionTheme";
import { oneParam } from "@/lib/format";
import { zonesForExhibition } from "@/lib/studio/exhibitionOps";
import type { Artwork } from "@/lib/types";

type WorkDraft = {
  id: string;
  title: string;
  artistName: string;
  zone: string | null;
  description: string | null;
  imageUrl: string;
  artistId: string;
};

export default function ExhibitionEditPage() {
  const id = oneParam(useParams<{ exhibitionId: string }>().exhibitionId);
  const app = useApp();
  const router = useRouter();
  const posterInputRef = useRef<HTMLInputElement>(null);

  const exhibition = app.exhibitions.find(
    (item) => item.id === id && item.galleryId === app.myGalleryId,
  );
  const canSave = app.role === "gallery-contracted";
  const readOnly = !canSave;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [posterName, setPosterName] = useState("");
  const [works, setWorks] = useState<WorkDraft[]>([]);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!exhibition || !app.ready) return;
    setTitle(exhibition.title);
    setDescription(exhibition.description ?? "");
    setVenue(exhibition.venue);
    setStartDate(exhibition.startDate);
    setEndDate(exhibition.endDate);
    setPosterUrl(exhibition.posterUrl);
    setPosterName("");
    const list = app.artworks
      .filter((a) => a.exhibitionId === exhibition.id)
      .map((a) => {
        const artist = app.artists.find((x) => x.id === a.artistId);
        return {
          id: a.id,
          title: a.title,
          artistName: artist?.name ?? "",
          zone: a.zone,
          description: a.description,
          imageUrl: a.imageUrl,
          artistId: a.artistId,
        };
      });
    setWorks(list);
    setReady(true);
  }, [exhibition, app.ready, app.artworks, app.artists]);

  const themeName = exhibition
    ? themeColorNameForExhibition(exhibition.id, exhibition.themeColorName)
    : "";
  const theme = resolveLeafletTheme(themeName);

  const zoneNames = useMemo(() => {
    if (!exhibition) return [] as string[];
    const fromOps = zonesForExhibition(app.exhibitionZones, exhibition.id).map(
      (z) => z.name,
    );
    const fromWorks = works.map((w) => w.zone).filter((z): z is string => Boolean(z));
    return [...new Set([...fromOps, ...fromWorks])];
  }, [app.exhibitionZones, exhibition, works]);

  async function onPoster(file: File | null) {
    if (!file || readOnly) return;
    try {
      const dataUrl = await compressImageFile(file);
      setPosterUrl(dataUrl);
      setPosterName(file.name);
      setError("");
    } catch {
      setError("포스터 이미지를 처리하지 못했습니다.");
    }
  }

  function updateWork(workId: string, patch: Partial<Pick<WorkDraft, "title" | "artistName">>) {
    if (readOnly) return;
    setWorks((prev) =>
      prev.map((w) => (w.id === workId ? { ...w, ...patch } : w)),
    );
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (!exhibition || readOnly) return;
    const nextTitle = title.trim();
    if (!nextTitle) {
      setError("전시명을 입력해 주세요.");
      return;
    }
    if (!startDate || !endDate) {
      setError("전시 기간을 입력해 주세요.");
      return;
    }
    for (const w of works) {
      if (!w.title.trim() || !w.artistName.trim()) {
        setError("작품명과 작가를 입력해 주세요.");
        return;
      }
    }

    app.patchExhibition(exhibition.id, {
      title: nextTitle,
      description: description.trim() || null,
      venue: venue.trim(),
      startDate,
      endDate,
      posterUrl,
    });

    for (const w of works) {
      const base = app.artworks.find((a) => a.id === w.id);
      if (!base) continue;
      const nextArtwork: Artwork = {
        ...base,
        title: w.title.trim(),
        description: w.description,
        imageUrl: w.imageUrl,
        zone: base.zone,
      };
      app.upsertArtwork(nextArtwork);

      const artist = app.artists.find((a) => a.id === w.artistId);
      if (artist && artist.name !== w.artistName.trim()) {
        app.upsertArtist({ ...artist, name: w.artistName.trim() });
      }
    }

    setError("");
    router.push("/studio/exhibitions");
  }

  if (!exhibition) {
    return (
      <Frame width="utility">
        <PageTitle title="전시 수정" />
        <p>전시를 찾을 수 없습니다.</p>
      </Frame>
    );
  }

  if (!ready) {
    return (
      <Frame width="utility">
        <PageTitle title="전시 수정" />
      </Frame>
    );
  }

  return (
    <Frame width="utility">
      <PageTitle title={exhibition.title} kicker="전시 수정" />
      {error ? <p className="mb-4 text-[14px]">{error}</p> : null}

      <form className="flex flex-col gap-6" onSubmit={save}>
        <label className="block">
          <span className="mb-2 block text-[14px] font-semibold">전시명</span>
          <input
            className="field"
            value={title}
            readOnly={readOnly}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-[14px] font-semibold">전시 소개</span>
          <textarea
            className="field min-h-24"
            value={description}
            readOnly={readOnly}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-[14px] font-semibold">전시 장소</span>
          <input
            className="field"
            value={venue}
            readOnly={readOnly}
            onChange={(e) => setVenue(e.target.value)}
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-[14px] font-semibold">전시 시작일</span>
            <input
              className="field"
              type="date"
              value={startDate}
              readOnly={readOnly}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-[14px] font-semibold">전시 종료일</span>
            <input
              className="field"
              type="date"
              value={endDate}
              readOnly={readOnly}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </label>
        </div>

        <div className="studio-card">
          <h3 className="mt-0 text-[15px] font-semibold">전시 포스터</h3>
          <input
            ref={posterInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            disabled={readOnly}
            onChange={(e) => {
              void onPoster(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
          {posterUrl ? (
            <>
              <img
                src={posterUrl}
                alt="포스터 미리보기"
                className="mt-1 max-h-48 rounded-lg object-contain"
              />
              {posterName ? (
                <p className="text-[13px] text-mute">{posterName}</p>
              ) : null}
              {!readOnly ? (
                <button
                  type="button"
                  className="btn btn-secondary mt-2"
                  onClick={() => posterInputRef.current?.click()}
                >
                  포스터 바꾸기
                </button>
              ) : null}
            </>
          ) : !readOnly ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => posterInputRef.current?.click()}
            >
              포스터 선택
            </button>
          ) : null}
        </div>

        <div className="studio-card">
          <h3 className="mt-0 text-[15px] font-semibold">테마 색상</h3>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="inline-block h-10 w-10 shrink-0 rounded-sm border border-hairline"
              style={{ background: theme.bg }}
              aria-hidden
            />
            <p className="m-0 text-[15px] font-semibold">{theme.name}</p>
          </div>
        </div>

        <div className="studio-card">
          <h3 className="mt-0 text-[15px] font-semibold">구역</h3>
          {zoneNames.length === 0 ? (
            <p className="m-0 text-[14px] text-mute">구역 없음</p>
          ) : (
            <ul className="m-0 list-none p-0">
              {zoneNames.map((name) => (
                <li key={name} className="text-[14px]">
                  {name}
                </li>
              ))}
            </ul>
          )}
        </div>

        {exhibition.floorPlanUrl ? (
          <div className="studio-card">
            <h3 className="mt-0 text-[15px] font-semibold">배치도</h3>
            <img
              src={exhibition.floorPlanUrl}
              alt=""
              className="mt-1 max-h-48 rounded-lg object-contain"
            />
          </div>
        ) : null}

        <div>
          <h3 className="mt-0 mb-3 text-[15px] font-semibold">작품</h3>
          {works.length === 0 ? (
            <p className="text-[14px] text-mute">작품이 없습니다.</p>
          ) : (
            <div className="table-wrap">
              <table className="studio-table">
                <thead>
                  <tr>
                    <th>작품명</th>
                    <th>작가</th>
                    <th>구역</th>
                  </tr>
                </thead>
                <tbody>
                  {works.map((w) => (
                    <tr key={w.id}>
                      <td>
                        <input
                          className="field"
                          value={w.title}
                          readOnly={readOnly}
                          onChange={(e) =>
                            updateWork(w.id, { title: e.target.value })
                          }
                        />
                      </td>
                      <td>
                        <input
                          className="field"
                          value={w.artistName}
                          readOnly={readOnly}
                          onChange={(e) =>
                            updateWork(w.id, { artistName: e.target.value })
                          }
                        />
                      </td>
                      <td>{w.zone ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {canSave ? (
            <button type="submit" className="btn btn-primary">
              저장
            </button>
          ) : null}
          <Link href="/studio/exhibitions" className="btn btn-secondary">
            내 전시
          </Link>
        </div>
      </form>
    </Frame>
  );
}
