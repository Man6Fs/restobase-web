"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { usePublicSite } from "../context/PublicSiteProvider";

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
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted-foreground">
        Cargando nuestra historia...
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
            <p className="text-xs font-semibold uppercase text-primary">
              Historia
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {story.title}
            </h1>
            {story.subtitle && (
              <p className="text-base text-muted-foreground">
                {story.subtitle}
              </p>
            )}
          </div>

          {story.body && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {story.body}
            </p>
          )}

          {milestones.length > 0 && (
            <div className="grid gap-4 pt-2 sm:grid-cols-3">
              {milestones.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <span className="font-mono text-lg font-bold text-primary">
                    {item.year}
                  </span>
                  <h3 className="mt-1 font-semibold">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Nosotros y Pilares */}
      {aboutUs && (
        <section className="space-y-6 border-t border-border pt-12">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-primary">
              Nosotros
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              {aboutUs.title}
            </h2>
            {aboutUs.subtitle && (
              <p className="text-sm text-muted-foreground">
                {aboutUs.subtitle}
              </p>
            )}
          </div>

          {aboutUs.body && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {aboutUs.body}
            </p>
          )}

          {pillars.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-3">
              {pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-muted/40 p-5"
                >
                  <h3 className="font-semibold">{pillar.title}</h3>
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
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-xl font-bold">{experience.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {experience.body}
            </p>
            <Link
              href="/carta"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <span>Descubrir nuestra carta</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {contact && (
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-xl font-bold">{contact.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{contact.body}</p>
            {typeof contact.extra_data?.support_email === "string" && (
              <p className="mt-4 text-sm font-medium">
                Correo de atención:{" "}
                <span className="text-primary">
                  {contact.extra_data.support_email}
                </span>
              </p>
            )}
            {typeof contact.extra_data?.claims_book_notice === "string" && (
              <p className="mt-3 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
                {contact.extra_data.claims_book_notice}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
