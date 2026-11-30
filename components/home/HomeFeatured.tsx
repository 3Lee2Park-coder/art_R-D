"use client";

import Link from "next/link";
import { WantedToggle } from "@/components/home/WantedToggle";
import { HOME_COPY } from "@/components/home/homeCopy";
import { SectionHeader, Shelf } from "@/components/ui";
import { formatPeriod } from "@/lib/format";
import { homeExhibitionHref } from "@/lib/home/sections";
import type { Exhibition, Gallery, Leaflet } from "@/lib/types";

function FeaturedCard({
  exhibition,
  gallery,
  leaflets,
  onSaved,
}: {
  exhibition: Exhibition;
  gallery: Gallery | undefined;
  leaflets: Pick<Leaflet, "exhibitionId">[];
  onSaved: () => void;
}) {
  const href = homeExhibitionHref(exhibition.id);
  return (
    <article className="home-featured-card">
      <Link
        href={href}
        className="home-featured-poster frame-poster"
        aria-label={`${exhibition.title} ${HOME_COPY.viewExhibition}`}
      >
        <img src={exhibition.posterUrl} alt={exhibition.title} />
      </Link>
      <div className="home-featured-info">
        {gallery ? <p className="eyebrow">{gallery.name}</p> : null}
        <h3 className="home-featured-title">
          <Link href={href}>{exhibition.title}</Link>
        </h3>
        <p className="home-featured-meta">
          {formatPeriod(exhibition.startDate, exhibition.endDate)}
        </p>
        <p className="home-featured-meta">{exhibition.venue}</p>
        <div className="home-featured-actions">
          <Link
            href={href}
            className="btn btn-primary"
            aria-label={`${exhibition.title} ${HOME_COPY.viewExhibition}`}
          >
            {HOME_COPY.viewExhibition}
          </Link>
          <WantedToggle
            exhibitionId={exhibition.id}
            size="full"
            leaflets={leaflets}
            onSaved={onSaved}
          />
        </div>
      </div>
    </article>
  );
}

export function HomeFeatured({
  exhibitions,
  galleries,
  leaflets,
  onSaved,
}: {
  exhibitions: Exhibition[];
  galleries: Gallery[];
  leaflets: Pick<Leaflet, "exhibitionId">[];
  onSaved: () => void;
}) {
  if (exhibitions.length === 0) return null;

  const galleryMap = new Map(galleries.map((g) => [g.id, g]));

  const cards = exhibitions.map((exhibition) => (
    <FeaturedCard
      key={exhibition.id}
      exhibition={exhibition}
      gallery={
        exhibition.galleryId
          ? galleryMap.get(exhibition.galleryId)
          : undefined
      }
      leaflets={leaflets}
      onSaved={onSaved}
    />
  ));

  return (
    <section
      className="home-section"
      id="home-featured"
      data-home-section="H-2"
    >
      <div className="page-wrap max-w-[1440px]">
        <SectionHeader title={HOME_COPY.h2Title} />
        {exhibitions.length === 1 ? (
          <div className="home-featured-single">{cards}</div>
        ) : (
          <div className="home-featured-shelf">
            <Shelf>{cards}</Shelf>
          </div>
        )}
      </div>
    </section>
  );
}
