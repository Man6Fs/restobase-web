"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  MapPin,
  Sparkles,
  Star,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import { usePublicSite } from "../context/PublicSiteProvider";
import {
  fetchPublicReviews,
  submitPublicReview,
} from "../services/publicPortalService";
import type { PublicReviewItem } from "../types";
import { FOCUS_RING_CLASS } from "../utils/formatters";

interface PromotionItem {
  badge?: string;
  title?: string;
  detail?: string;
}

interface FaqItem {
  q?: string;
  a?: string;
}

const MIN_REVIEW_CHARS = 10;

export function HomePortalView() {
  const { config, loading } = usePublicSite();
  const [reviews, setReviews] = useState<PublicReviewItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewBranchFilter, setReviewBranchFilter] = useState<string>("");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const [reviewBranchId, setReviewBranchId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadReviews(): Promise<void> {
      try {
        const response = await fetchPublicReviews(
          reviewBranchFilter ? Number(reviewBranchFilter) : undefined,
        );
        if (cancelled) {
          return;
        }
        setReviews(response.data);
        setAverageRating(response.meta.average_rating);
      } catch {
        // Mantiene estado actual en caso de fallo transitorio.
      } finally {
        if (!cancelled) {
          setReviewsLoading(false);
        }
      }
    }

    void loadReviews();

    return () => {
      cancelled = true;
    };
  }, [reviewBranchFilter]);

  const branches = config?.branches ?? [];
  const effectiveReviewBranchId =
    reviewBranchId || (branches[0] ? String(branches[0].id) : "");

  const hero = config?.sections.hero;
  const story = config?.sections.story;
  const experience = config?.sections.experience;
  const promotions = config?.sections.promotions;
  const faq = config?.sections.faq;

  const experienceHighlights = Array.isArray(experience?.extra_data?.highlights)
    ? (experience.extra_data.highlights as string[])
    : [];

  const promoItems = Array.isArray(promotions?.extra_data?.items)
    ? (promotions.extra_data.items as PromotionItem[])
    : [];

  const faqItems = Array.isArray(faq?.extra_data?.questions)
    ? (faq.extra_data.questions as FaqItem[])
    : [];

  const trimmedCommentLength = comment.trim().length;
  const commentNeedsMore =
    trimmedCommentLength > 0 && trimmedCommentLength < MIN_REVIEW_CHARS;

  async function handleReviewSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!effectiveReviewBranchId) {
      return;
    }

    if (trimmedCommentLength < MIN_REVIEW_CHARS) {
      setReviewError(
        `Tu comentario debe tener al menos ${MIN_REVIEW_CHARS} caracteres.`,
      );

      return;
    }

    setReviewError(null);
    setReviewFeedback(null);
    setSubmittingReview(true);

    try {
      const response = await submitPublicReview({
        branch_id: Number(effectiveReviewBranchId),
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim() || null,
        rating,
        comment: comment.trim(),
      });

      setReviewFeedback(response.message);
      setCustomerName("");
      setCustomerEmail("");
      setRating(5);
      setComment("");
    } catch (error) {
      setReviewError(
        error instanceof BffError
          ? error.message
          : "No fue posible enviar tu comentario.",
      );
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="pb-16">
      {/* Hero atmosférico 2 columnas con alto contraste figura-fondo */}
      <section className="public-hero-surface border-b border-border">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-22">
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-card/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary shadow-2xs">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {String(config?.settings.restaurant_name ?? "RestoBase")} ·
                Cocina de autor
              </span>
            </span>

            <h1 className="text-4xl font-bold tracking-tight text-balance text-foreground sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
              {hero?.title ?? "Cocina honesta, fuego vivo y sabor de origen"}
            </h1>

            <div
              aria-hidden="true"
              className="h-1 w-16 rounded-full bg-primary"
            />

            <p className="max-w-prose text-lg leading-relaxed text-muted-foreground">
              {hero?.subtitle ??
                "Descubre nuestra carta por sucursal, reserva tu mesa en línea o pide para recojo y delivery en minutos."}
            </p>

            {hero?.body && (
              <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                {hero.body}
              </p>
            )}

            {/* Disciplina 60-30-10: 1 CTA primario sólido + 1 secundario borde + 1 terciario texto */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/carta"
                className={`inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:opacity-92 ${FOCUS_RING_CLASS}`}
              >
                <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                <span>Explorar la Carta</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/reservas"
                className={`inline-flex min-h-12 items-center gap-2 rounded-xl border border-foreground/20 bg-card px-5 py-3 text-sm font-semibold text-foreground shadow-2xs transition-colors hover:border-primary/50 hover:bg-accent ${FOCUS_RING_CLASS}`}
              >
                <CalendarClock
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                <span>Reservar mesa</span>
              </Link>
              <Link
                href="/sedes"
                className={`inline-flex min-h-12 items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground ${FOCUS_RING_CLASS}`}
              >
                <span>Ver sedes</span>
              </Link>
            </div>
          </div>

          {/* Tarjeta lateral con cabecera espresso para contraste figura-fondo */}
          <aside className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-lg">
              <div className="public-espresso-band flex items-center justify-between gap-3 px-6 py-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#F09A7E]">
                    Atención en vivo
                  </p>
                  <p className="font-display mt-0.5 text-xl font-bold text-[#FAF7F2]">
                    Salón, Recojo y Delivery
                  </p>
                </div>
                <div className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-right backdrop-blur-xs">
                  <p className="flex items-center justify-end gap-1 text-sm font-bold tabular-nums text-[#FAF7F2]">
                    <Star
                      className="h-4 w-4 fill-[#E8B14A] text-[#E8B14A]"
                      aria-hidden="true"
                    />
                    <span>
                      {averageRating > 0 ? averageRating.toFixed(1) : "5.0"}
                    </span>
                  </p>
                  <p className="text-xs text-[#DFD5C9]">
                    {reviews.length > 0
                      ? `${reviews.length} reseñas`
                      : "Verificado"}
                  </p>
                </div>
              </div>

              <div className="p-5">
                {loading ? (
                  <div aria-busy="true" className="space-y-3">
                    <div className="h-16 animate-pulse rounded-xl bg-muted" />
                    <div className="h-16 animate-pulse rounded-xl bg-muted" />
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {branches.slice(0, 3).map((branch) => {
                      const firstSchedule = Object.entries(
                        branch.opening_hours ?? {},
                      )[0];

                      return (
                        <li key={branch.id}>
                          <Link
                            href={`/carta?sede=${encodeURIComponent(branch.slug)}`}
                            className={`group flex items-center justify-between gap-3 rounded-xl border border-border bg-background/80 p-3.5 transition-all hover:border-primary/45 hover:bg-accent/60 ${FOCUS_RING_CLASS}`}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-foreground">
                                {branch.name}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {branch.address}
                              </p>
                              {firstSchedule && (
                                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <Clock
                                    className="h-3.5 w-3.5 shrink-0 text-primary"
                                    aria-hidden="true"
                                  />
                                  <span className="truncate tabular-nums">
                                    {firstSchedule[0]}: {firstSchedule[1]}
                                  </span>
                                </p>
                              )}
                            </div>
                            <ArrowRight
                              className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                  <span>¿Ya hiciste un pedido?</span>
                  <Link
                    href="/seguimiento"
                    className={`font-semibold text-primary hover:underline ${FOCUS_RING_CLASS}`}
                  >
                    Consultar estado →
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Sedes sobre superficie marfil dominante */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Sucursales
            </p>
            <h2 className="text-3xl font-bold tracking-tight">
              Elige tu sede más cercana
            </h2>
            <p className="max-w-prose text-sm text-muted-foreground">
              Cada sucursal cuenta con carta diferenciada, stock del día y
              atención directa.
            </p>
          </div>
          <Link
            href="/sedes"
            className={`inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline ${FOCUS_RING_CLASS}`}
          >
            <span>Ver todas las sedes</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div aria-busy="true" className="grid gap-6 md:grid-cols-2">
            <div className="h-60 animate-pulse rounded-2xl bg-muted" />
            <div className="h-60 animate-pulse rounded-2xl bg-muted" />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {branches.map((branch) => (
              <article
                key={branch.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border border-t-4 border-t-primary bg-card p-6 shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Store className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xl font-bold tracking-tight">
                        {branch.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>
                          {branch.address}
                          {branch.city ? `, ${branch.city}` : ""}
                        </span>
                      </p>
                    </div>
                  </div>

                  <dl className="space-y-1.5 rounded-xl bg-muted/65 p-4 text-xs">
                    {Object.entries(branch.opening_hours ?? {}).map(
                      ([dayLabel, hours]) => (
                        <div
                          key={dayLabel}
                          className="flex items-center justify-between gap-2"
                        >
                          <dt className="font-semibold text-foreground">
                            {dayLabel}
                          </dt>
                          <dd className="tabular-nums text-muted-foreground">
                            {hours}
                          </dd>
                        </div>
                      ),
                    )}
                  </dl>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
                  <Link
                    href={`/carta?sede=${encodeURIComponent(branch.slug)}`}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-2xs hover:opacity-92 ${FOCUS_RING_CLASS}`}
                  >
                    <span>Ver carta y pedir</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  {branch.dine_in_enabled && (
                    <Link
                      href="/reservas"
                      className={`inline-flex min-h-11 items-center rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-accent ${FOCUS_RING_CLASS}`}
                    >
                      Reservar mesa
                    </Link>
                  )}
                  {branch.map_url && (
                    <a
                      href={branch.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_RING_CLASS}`}
                    >
                      Cómo llegar
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Experiencia e Historia — Composición editorial asimétrica sobre arena cálida */}
      {(experience || story) && (
        <section className="border-y border-border bg-muted/65 py-16">
          <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            {experience && (
              <div className="space-y-5 lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  La experiencia
                </p>
                <h2 className="text-3xl font-bold tracking-tight">
                  {experience.title}
                </h2>
                {experience.subtitle && (
                  <p className="max-w-prose text-base font-medium text-foreground/85">
                    {experience.subtitle}
                  </p>
                )}
                {experience.body && (
                  <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                    {experience.body}
                  </p>
                )}
                {experienceHighlights.length > 0 && (
                  <ul className="grid gap-3 pt-2 sm:grid-cols-2">
                    {experienceHighlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-card/80 p-3.5 text-sm shadow-2xs"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="leading-snug text-foreground">
                          {highlight}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {story && (
              <div className="flex flex-col justify-between rounded-3xl border border-border bg-card p-8 shadow-sm lg:col-span-5">
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                    Nuestra esencia
                  </p>
                  <h2 className="text-2xl font-bold tracking-tight">
                    {story.title}
                  </h2>
                  {story.subtitle && (
                    <p className="max-w-prose text-sm font-medium text-foreground/80">
                      {story.subtitle}
                    </p>
                  )}
                  {story.body && (
                    <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                      {story.body}
                    </p>
                  )}
                </div>
                <div className="mt-6 border-t border-border pt-5">
                  <Link
                    href="/nosotros"
                    className={`inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline ${FOCUS_RING_CLASS}`}
                  >
                    <span>Conoce nuestra historia y pilares</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Banda oscura de ruptura tonal (Espresso) para Promociones */}
      {promotions && promoItems.length > 0 && (
        <section className="public-espresso-band py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#F09A7E]">
                  Destacados de temporada
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-[#FAF7F2]">
                  {promotions.title}
                </h2>
                {promotions.subtitle && (
                  <p className="max-w-prose text-sm text-[#D6CBC0]">
                    {promotions.subtitle}
                  </p>
                )}
              </div>
              <Link
                href="/carta"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#B03B20] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-92 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06545] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1C1714]"
              >
                <span>Ver carta completa</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {promoItems.map((promo, index) => (
                <article
                  key={index}
                  className="flex flex-col justify-between rounded-2xl border border-[#3B2F28] bg-[#251E1A]/90 p-6 shadow-md backdrop-blur-xs"
                >
                  <div>
                    {promo.badge && (
                      <span className="inline-block rounded-full bg-[#E8B14A]/20 px-3 py-1 text-xs font-semibold text-[#F4CA74]">
                        {promo.badge}
                      </span>
                    )}
                    <h3 className="mt-3 text-xl font-bold tracking-tight text-[#FAF7F2]">
                      {promo.title}
                    </h3>
                    <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#D6CBC0]">
                      {promo.detail}
                    </p>
                  </div>
                  <div className="mt-5 border-t border-[#3B2F28] pt-4">
                    <Link
                      href="/carta"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F09A7E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06545] focus-visible:ring-offset-2 focus-visible:ring-offset-[#251E1A]"
                    >
                      <span>Pedir en carta digital</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Reseñas con comillas editoriales display + Formulario diferenciado */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  Comunidad
                </p>
                <h2 className="mt-1 text-3xl font-bold tracking-tight">
                  Opiniones de nuestros clientes
                </h2>
                <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold tabular-nums text-amber-800 dark:text-amber-300">
                    <Star
                      className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                      aria-hidden="true"
                    />
                    {averageRating.toFixed(1)}
                  </span>
                  <span>{reviews.length} comentarios verificados</span>
                </p>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="home-review-branch-filter"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Filtrar por sede
                </label>
                <select
                  id="home-review-branch-filter"
                  value={reviewBranchFilter}
                  onChange={(event) => {
                    setReviewsLoading(true);
                    setReviewBranchFilter(event.target.value);
                  }}
                  className={`min-h-10 rounded-lg border border-input bg-card px-3 py-2 text-xs font-medium ${FOCUS_RING_CLASS}`}
                >
                  <option value="">Todas las sedes</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={String(branch.id)}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {reviewsLoading ? (
              <div aria-busy="true" className="grid gap-4 sm:grid-cols-2">
                <div className="h-44 animate-pulse rounded-2xl bg-muted" />
                <div className="h-44 animate-pulse rounded-2xl bg-muted" />
              </div>
            ) : reviews.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
                Aún no hay comentarios publicados para esta sede. ¡Sé el primero
                en contar tu experiencia usando el formulario!
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    className="relative flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-2xs"
                  >
                    <div>
                      <span
                        aria-hidden="true"
                        className="font-display block text-4xl leading-none text-primary/35 select-none"
                      >
                        “
                      </span>
                      <p className="mt-1 text-sm leading-relaxed text-foreground/90">
                        {review.comment}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {review.customer_name}
                        </p>
                        {review.branch_name && (
                          <p className="truncate text-xs text-muted-foreground">
                            {review.branch_name}
                          </p>
                        )}
                      </div>
                      <div
                        aria-label={`Calificación: ${review.rating} de 5 estrellas`}
                        className="flex shrink-0 items-center gap-0.5 text-amber-500"
                      >
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 ${
                              idx < review.rating
                                ? "fill-amber-500 text-amber-500"
                                : "text-muted-foreground/30"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm lg:col-span-5">
            <div className="border-b border-border bg-muted/60 px-6 py-5">
              <h3 className="text-xl font-bold tracking-tight">
                Comparte tu experiencia
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Los comentarios pasan por una verificación rápida antes de
                publicarse.
              </p>
            </div>

            <div className="p-6">
              {reviewFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-4 rounded-xl border border-emerald-600/30 bg-emerald-600/10 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-300"
                >
                  {reviewFeedback}
                </div>
              )}

              {reviewError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
                >
                  {reviewError}
                </div>
              )}

              <form
                onSubmit={(event) => void handleReviewSubmit(event)}
                className="space-y-4"
              >
                <div className="space-y-1">
                  <label
                    htmlFor="review-branch-select"
                    className="text-xs font-semibold text-foreground"
                  >
                    Sede visitada *
                  </label>
                  <select
                    id="review-branch-select"
                    required
                    value={effectiveReviewBranchId}
                    onChange={(event) => setReviewBranchId(event.target.value)}
                    className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  >
                    {branches.map((branch) => (
                      <option key={branch.id} value={String(branch.id)}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>

                <fieldset className="space-y-1">
                  <legend className="text-xs font-semibold text-foreground">
                    Calificación ({rating} de 5 estrellas)
                  </legend>
                  <div
                    role="radiogroup"
                    aria-label="Seleccionar calificación de 1 a 5 estrellas"
                    className="flex gap-1"
                  >
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={rating === value}
                        aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
                        onClick={() => setRating(value)}
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-accent ${FOCUS_RING_CLASS}`}
                      >
                        <Star
                          aria-hidden="true"
                          className={`h-5 w-5 ${
                            value <= rating
                              ? "fill-amber-500 text-amber-500"
                              : "text-muted-foreground/40"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="space-y-1">
                  <label
                    htmlFor="review-customer-name"
                    className="text-xs font-semibold text-foreground"
                  >
                    Tu nombre *
                  </label>
                  <input
                    id="review-customer-name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Ej. Carlos Paredes"
                    className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="review-customer-email"
                    className="text-xs font-semibold text-foreground"
                  >
                    Correo electrónico (opcional)
                  </label>
                  <input
                    id="review-customer-email"
                    type="email"
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(event) => setCustomerEmail(event.target.value)}
                    placeholder="nombre@correo.com"
                    className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="review-comment"
                      className="text-xs font-semibold text-foreground"
                    >
                      Tu comentario *
                    </label>
                    <span
                      id="review-comment-hint"
                      className={`text-xs tabular-nums ${
                        commentNeedsMore
                          ? "font-medium text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      {trimmedCommentLength}/{MIN_REVIEW_CHARS} mín.
                    </span>
                  </div>
                  <textarea
                    id="review-comment"
                    rows={3}
                    required
                    minLength={MIN_REVIEW_CHARS}
                    aria-describedby="review-comment-hint"
                    aria-invalid={commentNeedsMore}
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder="Cuéntanos qué plato probaste y cómo fue la atención..."
                    className={`w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <Button
                  type="submit"
                  className="min-h-11 w-full rounded-xl font-semibold"
                  disabled={submittingReview || !effectiveReviewBranchId}
                >
                  {submittingReview ? "Enviando..." : "Enviar reseña"}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Preguntas frecuentes sobre arena cálida */}
      {faq && faqItems.length > 0 && (
        <section className="border-t border-border bg-muted/50 py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Resolvemos tus dudas
              </p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight">
                {faq.title}
              </h2>
              {faq.subtitle && (
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {faq.subtitle}
                </p>
              )}
            </div>

            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-2xs">
              {faqItems.map((entry, idx) => {
                const isOpen = openFaqIndex === idx;
                const panelId = `home-faq-panel-${idx}`;

                return (
                  <div key={idx} className={isOpen ? "bg-accent/35" : ""}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className={`flex min-h-14 w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold transition-colors hover:bg-accent/45 ${FOCUS_RING_CLASS}`}
                    >
                      <span>{entry.q}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 text-primary transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        id={panelId}
                        className="px-6 pb-5 text-sm leading-relaxed text-muted-foreground"
                      >
                        <p className="max-w-prose">{entry.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
