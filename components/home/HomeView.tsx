"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { ArtistCard, ArtworkCard } from "@/components/cards";
import { HomeFeatured } from "@/components/home/HomeFeatured";
import { HomePeriodGrid } from "@/components/home/HomePeriodGrid";
import { HomeToast } from "@/components/home/HomeToast";
import { HomeTypeCarousel } from "@/components/home/HomeTypeCarousel";
import { HOME_COPY } from "@/components/home/homeCopy";
import { StackedSharePreview } from "@/components/leaflet/StackedSharePreview";
import { useApp } from "@/components/providers";
import { SectionHeader, Shelf, SiteFooter, useTitle } from "@/components/ui";
import { todayISO } from "@/lib/format";
import {
  featuredExhibitions,
  homeArtworks,
  homeBaseExhibitions,
  periodCards,
} from "@/lib/home/sections";
import type { TypeName } from "@/lib/leaflet/typeTable";

export function HomeView() {
  useTitle("RestArt");
  const app = useApp();
  const [toast, setToast] = useState<string | null>(null);
  const onSaved = useCallback(() => setToast(HOME_COPY.wantedToast), []);
  const clearToast = useCallback(() => setToast(null), []);

  const today = todayISO();
  const leaflets = useMemo(
    () => [...app.savedLeaflets, ...app.archivedLeaflets],
    [app.savedLeaflets, app.archivedLeaflets],
  );

  const base = useMemo(
    () => homeBaseExhibitions(app.exhibitions, app.galleries, today),
    [app.exhibitions, app.galleries, today],
  );
  const featured = useMemo(
    () => featuredExhibitions(base, app.galleries, today),
    [base, app.galleries, today],
  );
  const artworks = useMemo(
    () => homeArtworks(app.artworks, featured),
    [app.artworks, featured],
  );
  const periods = useMemo(() => periodCards(base, today), [base, today]);

  const artistById = useMemo(
    () => new Map(app.artists.map((a) => [a.id, a])),
    [app.artists],
  );

  const memberTypeName = useMemo((): TypeName | null => {
    if (app.role === "visitor-guest") return null;
    const withType = leaflets
      .filter((l) => l.result?.typeName)
      .slice()
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
    return (withType[0]?.result?.typeName as TypeName | undefined) ?? null;
  }, [app.role, leaflets]);

  function scrollToFeatured() {
    document.getElementById("home-featured")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <>
      <section
        className="band bg-canvas-dark-deep text-white home-hero"
        id="home-hero"
        data-home-section="H-1"
      >
        <div className="band-inner home-hero-inner page-wrap max-w-[1440px]">
          <div className="home-hero-copy">
            <h1 className="home-hero-title">{HOME_COPY.h1Title}</h1>
            {featured.length > 0 ? (
              <button
                type="button"
                className="btn btn-accent home-hero-cta"
                onClick={scrollToFeatured}
              >
                {HOME_COPY.h1Cta}
              </button>
            ) : null}
          </div>
          <StackedSharePreview
            locale="ko"
            maxWidth="min(70vw, 300px)"
            className="home-hero-cards"
          />
        </div>
      </section>

      <HomeFeatured
        exhibitions={featured}
        galleries={app.galleries}
        leaflets={leaflets}
        onSaved={onSaved}
      />

      {artworks.length > 0 ? (
        <section
          className="home-section"
          id="home-artworks"
          data-home-section="H-3"
        >
          <div className="page-wrap max-w-[1440px]">
            <SectionHeader
              title={HOME_COPY.h3Title}
              action={
                <Link href="/artworks" className="link">
                  {HOME_COPY.more}
                </Link>
              }
            />
            <div className="home-artwork-shelf">
              <Shelf>
                {artworks.map((artwork) => (
                  <div key={artwork.id} className="home-artwork-slot">
                    <ArtworkCard
                      artwork={artwork}
                      artistName={artistById.get(artwork.artistId)?.name}
                      shelf
                    />
                  </div>
                ))}
              </Shelf>
            </div>
          </div>
        </section>
      ) : null}

      <HomePeriodGrid
        cards={periods}
        galleries={app.galleries}
        leaflets={leaflets}
        today={today}
        onSaved={onSaved}
      />

      <HomeTypeCarousel memberTypeName={memberTypeName} />

      {app.artists.length > 0 ? (
        <section
          className="home-section"
          id="home-artists"
          data-home-section="H-8"
        >
          <div className="page-wrap max-w-[1440px]">
            <SectionHeader
              title={HOME_COPY.artists}
              action={
                <Link href="/artists" className="link">
                  {HOME_COPY.more}
                </Link>
              }
            />
            <div className="home-artist-shelf">
              <Shelf>
                {app.artists.map((artist) => (
                  <div key={artist.id} className="home-artist-slot">
                    <ArtistCard artist={artist} shelf />
                  </div>
                ))}
              </Shelf>
            </div>
          </div>
        </section>
      ) : null}

      <section
        className="band bg-canvas-dark-deep text-white home-band"
        id="home-operator"
        data-home-section="H-9"
      >
        <div className="band-inner home-band-inner page-wrap max-w-[1440px]">
          <p className="home-band-title section-title">{HOME_COPY.operatorTitle}</p>
          <Link href="/login" className="btn btn-accent">
            {HOME_COPY.operatorCta}
          </Link>
        </div>
      </section>

      <SiteFooter />
      <HomeToast message={toast} onDone={clearToast} />
    </>
  );
}
