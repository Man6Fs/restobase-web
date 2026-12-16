"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { usePublicSite } from "../context/PublicSiteProvider";
import { FOCUS_RING_CLASS } from "../utils/formatters";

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
        className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="space-y-3">
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="h-10 w-2/3 animate-pulse rounded-lg bg-muted" />
          <div className="h-20 max-w-prose animate-pulse rounded-lg bg-muted" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        </div>
      </div>
    );
  }

  const story = config?.sections.story;
  const aboutUs = config?.sections.about_us;
  const experience = config?.sections.experience;
  const contact = config?.sections.contact;

  const milestones = Array.isArray(story?.extra_data?.milestones)
    ? (story.extra_data.milestones as MilestoneItem[])
    : [];

  const pillars = Array.isArray(aboutUs?.extra_data?.pillars)
    ? (aboutUs.extra_data.pillars as PillarItem[])
    : [];

  return (
    <div className="pb-16">
      {/* Cabecera e Historia */}
      {story && (
        <section className="public-hero-surface border-b border-border py-14">
          <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6 lg:px-8">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Nuestra Historia
              </p>
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
                {story.title}
              </h1>
              {story.subtitle && (
                <p className="max-w-prose text-lg text-muted-foreground">
                  {story.subtitle}
                </p>
              )}
              {story.body && (
                <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                  {story.body}
                </p>
              )}
            </div>

            {/* Timeline visual con conector horizontal continuo */}
            {milestones.length > 0 && (
              <div className="relative pt-4">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-9 right-10 left-10 hidden h-0.5 bg-primary/25 sm:block"
                />
                <ol className="relative grid gap-5 sm:grid-cols-3">
                  {milestones.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="relative z-10 inline-flex h-10 items-center justify-center rounded-full bg-primary px-3.5 font-mono text-xs font-bold tabular-nums text-primary-foreground shadow-xs">
                          {item.year}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-px flex-1 bg-border sm:hidden"
                        />
                      </div>
                      <h2 className="mt-4 text-lg font-bold tracking-tight">
                        {item.title}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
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

      {/* Pilares en banda oscura espresso para ritmo visual */}
      {aboutUs && (
        <section className="public-espresso-band py-16">
          <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6 lg:px-8">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F09A7E]">
                Filosofía y Pilares
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#FAF7F2]">
                {aboutUs.title}
              </h2>
              {aboutUs.subtitle && (
                <p className="max-w-prose text-sm text-[#D6CBC0]">
                  {aboutUs.subtitle}
                </p>
              )}
              {aboutUs.body && (
                <p className="max-w-prose text-sm leading-relaxed text-[#D6CBC0]">
                  {aboutUs.body}
                </p>
              )}
            </div>

            {pillars.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-3">
                {pillars.map((pillar, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#3B2F28] bg-[#251E1A]/90 p-6"
                  >
                    <span className="font-display text-2xl font-bold text-[#F09A7E]">
                      0{idx + 1}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-[#FAF7F2]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#D6CBC0]">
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
      <section className="mx-auto max-w-5xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          {experience && (
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  En tu mesa
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight">
                  {experience.title}
                </h2>
                <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
                  {experience.body}
                </p>
              </div>
              <div className="mt-6">
                <Link
                  href="/carta"
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-2xs hover:opacity-92 ${FOCUS_RING_CLASS}`}
                >
                  <span>Descubrir nuestra carta</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {contact && (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Atención al cliente
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight">
                {contact.title}
              </h2>
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
                {contact.body}
              </p>
              {typeof contact.extra_data?.support_email === "string" && (
                <p className="mt-4 text-sm font-medium">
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
                <p className="mt-4 rounded-xl bg-muted/65 p-3.5 text-xs leading-relaxed text-muted-foreground">
                  {contact.extra_data.claims_book_notice}
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
