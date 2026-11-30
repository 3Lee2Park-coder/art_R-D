"use client";

import Link from "next/link";
import { WantedToggle } from "@/components/home/WantedToggle";
import { HOME_COPY } from "@/components/home/homeCopy";
import { SectionHeader } from "@/components/ui";
import {
  closingLabel,
  homeExhibitionHref,
  upcomingLabel,
  type PeriodCard,
  type PeriodKey,
} from "@/lib/home/sections";
import type { Exhibition, Gallery, Leaflet } from "@/lib/types";

const PERIOD_TITLE: Record<PeriodKey, string> = {
  upcoming: HOME_COPY.periodUpcoming,
  closing: HOME_COPY.periodClosing,
  week: HOME_COPY.periodWeek,
};

function rowBadge(
  key: PeriodKey,
  exhibition: Exhibition,
  today: string,
): string | null {
  if (key === "upcoming") return upcomingLabel(exhibition.startDate);
  if (key === "closing") return closingLabel(exhibition.endDate, today);
  return null;
}

function PeriodCardView({
  card,
  galleries,
  leaflets,
  today,
  onSaved,
}: {
  card: PeriodCard;
  galleries: Map<string, Gallery>;
  leaflets: Pick<Leaflet, "exhibitionId">[];
  today: string;
  onSaved: () => void;
}) {
  const cover = card.rows[0]!;
  return (
    <article className="period-card" data-period={card.key}>
      <Link
        href="/exhibitions"
        className="period-card-cover"
        tabIndex={-1}
        aria-hidden
      >
        <img src={cover.posterUrl} alt="" />
      </Link>
      <h3 className="period-card-title card-title">{PERIOD_TITLE[card.key]}</h3>
      <ul className="period-card-rows">
        {card.rows.map((exhibition) => {
          const gallery = exhibition.galleryId
            ? galleries.get(exhibition.galleryId)
            : undefined;
          const badge = rowBadge(card.key, exhibition, today);
          const place = [gallery?.name, exhibition.venue]
            .filter(Boolean)
            .join(" · ");
          return (
            <li key={exhibition.id} className="period-card-row">
              <Link
                href={homeExhibitionHref(exhibition.id)}
                className="period-card-row-link"
              >
                <img
                  src={exhibition.posterUrl}
                  alt=""
                  className="period-card-thumb"
                />
                <span className="period-card-row-text">
                  <span className="period-card-row-title">
                    {exhibition.title}
                    {badge ? (
                      <span className="period-card-badge">{badge}</span>
                    ) : null}
                  </span>
                  {place ? (
                    <span className="period-card-row-place caption">{place}</span>
                  ) : null}
                </span>
              </Link>
              <WantedToggle
                exhibitionId={exhibition.id}
                size="icon"
                leaflets={leaflets}
                onSaved={onSaved}
              />
            </li>
          );
        })}
      </ul>
      <Link href="/exhibitions" className="period-card-all link">
        {HOME_COPY.periodAll}
      </Link>
    </article>
  );
}

export function HomePeriodGrid({
  cards,
  galleries,
  leaflets,
  today,
  onSaved,
}: {
  cards: PeriodCard[];
  galleries: Gallery[];
  leaflets: Pick<Leaflet, "exhibitionId">[];
  today: string;
  onSaved: () => void;
}) {
  if (cards.length === 0) return null;
  const map = new Map(galleries.map((g) => [g.id, g]));

  return (
    <section
      className="home-section"
      id="home-period"
      data-home-section="H-4~6"
    >
      <div className="page-wrap max-w-[1440px]">
        <SectionHeader
          title={HOME_COPY.periodSection}
          action={
            <Link href="/exhibitions" className="link">
              {HOME_COPY.more}
            </Link>
          }
        />
        <div className="period-grid">
          {cards.map((card) => (
            <PeriodCardView
              key={card.key}
              card={card}
              galleries={map}
              leaflets={leaflets}
              today={today}
              onSaved={onSaved}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
