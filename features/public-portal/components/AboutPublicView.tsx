"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, ShoppingBag } from "lucide-react";
import { usePublicSite } from "../context/PublicSiteProvider";
import { FOCUS_RING_CLASS } from "../utils/formatters";
import { EditorialHeading } from "./EditorialHeading";

interface MilestoneItem {
  year?: string;
  title?: string;
  detail?: string;
}

interface PillarItem {
  title?: string;
  detail?: string;
}

export function AboutPublicView() {
  const { config, loading } = usePublicSite();

  if (loading) {
    return (
      <div
        aria-busy="true"
        className="mx-auto max-w-5xl space-y-10 px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="mx-auto h-10 w-72 animate-pulse rounded bg-muted" />
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="h-44 animate-pulse rounded-xl bg-muted" />
          <div className="h-44 animate-pulse rounded-xl bg-muted" />
          <div className="h-44 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  const story = config?.sections.story;
  const aboutUs = config?.sections.about_us;
  const experience = config?.sections.experience;
  const contact = config?.sections.contact;
  const restaurantName = String(
    config?.settings.restaurant_name ?? "RestoBase",
  );

  const milestones = Array.isArray(story?.extra_data?.milestones)
    ? (story.extra_data.milestones as MilestoneItem[])
    : [];

  const pillars = Array.isArray(aboutUs?.extra_data?.pillars)
    ? (aboutUs.extra_data.pillars as PillarItem[])
    : [];

  return (
    <div>
      {/* Historia y Timeline dorado */}
      {story && (
        <section className="public-hero-surface border-b border-border py-16">
          <div className="mx-auto max-w-5xl space-y-10 px-4 sm:px-6 lg:px-8">
            <EditorialHeading
              as="h1"
              lead="Nuestra"
              accent="Historia"
              subtitle={story.subtitle ?? undefined}
            />

            {story.body && (
              <p className="mx-auto max-w-3xl text-center text-sm leading-relaxed text-[#D7CFC3] sm:text-base">
                {story.body}
              </p>
            )}

            {milestones.length > 0 && (
              <div className="relative pt-4">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-9 right-10 left-10 hidden h-px bg-primary/40 sm:block"
                />
                <ol className="relative grid gap-6 sm:grid-cols-3">
                  {milestones.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex flex-col rounded-xl border border-border bg-card p-6 shadow-md"
                    >
                      <div className="flex items-center gap-3">
                        <span className="relative z-10 inline-flex h-10 items-center justify-center rounded-full bg-primary px-4 font-mono text-xs font-bold tabular-nums text-primary-foreground shadow-sm">
                          {item.year}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-px flex-1 bg-border sm:hidden"
                        />
                      </div>
                      <h2 className="font-display mt-4 text-lg font-bold uppercase tracking-wide text-[#F7F3EC]">
                        {item.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {item.detail}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Pilares sobre trama de cruces '+' */}
      {aboutUs && (
        <section className="public-cross-pattern border-b border-border py-16">
          <div className="mx-auto max-w-5xl space-y-10 px-4 sm:px-6 lg:px-8">
            <EditorialHeading
              lead="Filosofía y"
              accent="Pilares"
              subtitle={aboutUs.subtitle ?? aboutUs.body ?? undefined}
            />

            {pillars.length > 0 && (
              <div className="grid gap-6 sm:grid-cols-3">
                {pillars.map((pillar, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-border bg-card/90 p-6 text-center shadow-sm"
                  >
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary font-display text-base font-bold text-primary-foreground">
                      0{idx + 1}
                    </div>
                    <h3 className="font-display mt-4 text-base font-bold uppercase tracking-wide text-[#F7F3EC]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {pillar.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Experiencia + Contacto */}
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          {experience && (
            <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                  En tu mesa
                </p>
                <h2 className="font-display mt-2 text-2xl font-bold uppercase tracking-wide text-[#F7F3EC]">
                  {experience.title}
                </h2>
                <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">
                  {experience.body}
                </p>
              </div>
              <div className="mt-6">
                <Link
                  href="/carta"
                  className={`inline-flex min-h-11 items-center gap-2 rounded-md border border-primary/70 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-primary hover:bg-primary hover:text-primary-foreground ${FOCUS_RING_CLASS}`}
                >
                  <span>Descubrir nuestra carta</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {contact && (
            <div className="rounded-xl border border-border bg-card p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                Atención al cliente
              </p>
              <h2 className="font-display mt-2 text-2xl font-bold uppercase tracking-wide text-[#F7F3EC]">
                {contact.title}
              </h2>
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">
                {contact.body}
              </p>
              {typeof contact.extra_data?.support_email === "string" && (
                <p className="mt-4 text-sm font-medium text-[#F7F3EC]">
                  Correo oficial:{" "}
                  <a
                    href={`mailto:${contact.extra_data.support_email}`}
                    className={`font-semibold text-primary hover:underline ${FOCUS_RING_CLASS}`}
                  >
                    {contact.extra_data.support_email}
                  </a>
                </p>
              )}
              {typeof contact.extra_data?.claims_book_notice === "string" && (
                <p className="mt-4 rounded-lg border border-border bg-muted p-3.5 text-xs leading-relaxed text-muted-foreground">
                  {contact.extra_data.claims_book_notice}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Banda carmesí de cierre */}
      <section className="public-crimson-band border-t border-white/10 py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-[#FAF6EF] sm:text-3xl">
            Vive la experiencia {restaurantName}
          </h2>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/carta"
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground shadow-md hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#881D23]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Explorar carta</span>
            </Link>
            <Link
              href="/reservas"
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/80 px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#881D23]"
            >
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>Reservar mesa</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
