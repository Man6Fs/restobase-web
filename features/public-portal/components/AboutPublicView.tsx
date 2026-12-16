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
          <div className="h-36 animate-pulse rounded-2xl bg-muted" />
          <div className="h-36 animate-pulse rounded-2xl bg-muted" />
          <div className="h-36 animate-pulse rounded-2xl bg-muted" />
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
    <div className="mx-auto max-w-5xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
      {/* Historia */}
      {story && (
        <section className="space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Historia
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {story.title}
            </h1>
            {story.subtitle && (
              <p className="max-w-prose text-base text-muted-foreground">
                {story.subtitle}
              </p>
            )}
          </div>

          {story.body && (
            <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
              {story.body}
            </p>
          )}

          {milestones.length > 0 && (
            <ol className="grid gap-4 pt-2 sm:grid-cols-3">
              {milestones.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-2xl border border-border bg-card p-5 shadow-2xs"
                >
                  <span className="inline-block rounded-lg bg-primary/10 px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-primary">
                    {item.year}
                  </span>
                  <h2 className="mt-3 text-base font-bold">{item.title}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {/* Nosotros y Pilares */}
      {aboutUs && (
        <section className="space-y-6 border-t border-border pt-12">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Nosotros
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {aboutUs.title}
            </h2>
            {aboutUs.subtitle && (
              <p className="max-w-prose text-sm text-muted-foreground">
                {aboutUs.subtitle}
              </p>
            )}
          </div>

          {aboutUs.body && (
            <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
              {aboutUs.body}
            </p>
          )}

          {pillars.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-3">
              {pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-border bg-muted/40 p-5"
                >
                  <span className="font-mono text-xs font-bold text-primary">
                    0{idx + 1}
                  </span>
                  <h3 className="mt-1.5 text-base font-bold">{pillar.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {pillar.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Experiencia + Contacto */}
      <section className="grid gap-6 border-t border-border pt-12 md:grid-cols-2">
        {experience && (
          <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-2xs">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                {experience.title}
              </h2>
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
                {experience.body}
              </p>
            </div>
            <div className="mt-6">
              <Link
                href="/carta"
                className={`inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline ${FOCUS_RING_CLASS}`}
              >
                <span>Descubrir nuestra carta</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {contact && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
            <h2 className="text-xl font-bold tracking-tight">
              {contact.title}
            </h2>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
              {contact.body}
            </p>
            {typeof contact.extra_data?.support_email === "string" && (
              <p className="mt-4 text-sm font-medium">
                Correo de atención:{" "}
                <a
                  href={`mailto:${contact.extra_data.support_email}`}
                  className={`font-semibold text-primary hover:underline ${FOCUS_RING_CLASS}`}
                >
                  {contact.extra_data.support_email}
                </a>
              </p>
            )}
            {typeof contact.extra_data?.claims_book_notice === "string" && (
              <p className="mt-3 rounded-xl bg-muted/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
                {contact.extra_data.claims_book_notice}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
